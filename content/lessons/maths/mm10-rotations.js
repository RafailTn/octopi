import { md, fmt } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const tidyM = M => M.map(r => r.map(tidy));
const vec = v => `(${v.join(', ')})`;
const par = x => (x < 0 ? `(${x})` : `${x}`);
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.join(' \\\\ ')} \\end{pmatrix}`;
const column = (M, j) => M.map(r => r[j]);
const terms = (a, b) => a.map((x, i) => `${par(x)} \\cdot ${par(b[i])}`).join(' + ');

export default {
  id: 'mm10-rotations',
  title: 'Orthonormal bases and rotations',
  track: 'maths',
  minutes: 14,
  question: 'Which matrices move the plane without changing any length or angle, and why are bases built from them so convenient?',
  summary: 'Recognise an orthonormal basis, read off coordinates in it with dot products, test whether a matrix is orthogonal, and write down the matrix of a rotation in the plane.',
  prereqs: ['mm06-linear-maps', 'mm09-projections'],
  sources: [
    { book: 'mml', chapter: 3, section: '3.5' },
    { book: 'mml', chapter: 3, section: '3.9' },
  ],
  misconceptions: {
    'orthogonal-needs-unit': 'Calling a matrix orthogonal when its columns are perpendicular but not of length 1',
    'transpose-is-inverse': 'Assuming the transpose of any matrix is its inverse',
  },

  setup({ E }) {
    const L = E.linalg;
    const gram = M => tidyM(L.matmul(L.transpose(M), M));
    const isOrth = M => JSON.stringify(gram(M)) === JSON.stringify(L.eye(2));

    // The orthogonal matrix used throughout, and a start for the figure that is not orthogonal.
    const Q = [[0.6, -0.8], [0.8, 0.6]];
    const q1 = column(Q, 0), q2 = column(Q, 1);
    const start = [[1.2, 0.4], [0, 1]];
    const qDeg = tidy((Math.atan2(q1[1], q1[0]) * 180) / Math.PI);

    // Worked example: coordinates by dot products.
    const x = [5, 10];
    const cx = L.matvec(L.transpose(Q), x).map(tidy);
    const rebuilt = L.add(L.scale(q1, cx[0]), L.scale(q2, cx[1])).map(tidy);
    const viaSolve = L.solve(Q, x).map(tidy);

    // Rotation by a quarter turn.
    const R90 = tidyM(L.rotation2(Math.PI / 2));
    const rv = [3, 1], R90rv = L.matvec(R90, rv);

    // Supported practice: another orthonormal basis.
    const P = [[0.8, -0.6], [0.6, 0.8]];
    const p1 = column(P, 0), p2 = column(P, 1);
    const px = [5, -5];
    const pc = L.matvec(L.transpose(P), px).map(tidy);

    // Which matrix is orthogonal?
    const N1 = [[1, 1], [-1, 1]], N2 = [[1, 1], [0, 1]], N3 = [[2, 0], [0, 0.5]];

    // Interact: an orthogonal matrix that sends w to a given image.
    const w = [2, 1], wTo = [-1, 2];

    // Dot products survive.
    const u = [3, 1], v = [2, -2];
    const Qu = L.matvec(Q, u).map(tidy), Qv = L.matvec(Q, v).map(tidy);

    // Transfer: distances between data points.
    const a = [5, 0], b = [1, 3];
    const S = [[2, 0], [0, 1]];
    const Qa = L.matvec(Q, a).map(tidy), Qb = L.matvec(Q, b).map(tidy);
    const Sa = L.matvec(S, a), Sb = L.matvec(S, b);

    return {
      Q, q1, q2, start, qDeg, startOrth: isOrth(start), QtQ: gram(Q), Qinv: tidyM(L.inverse(Q)), Qt: L.transpose(Q),
      q11: tidy(L.dot(q1, q1)), q22: tidy(L.dot(q2, q2)), q12: tidy(L.dot(q1, q2)),
      x, cx, rebuilt, viaSolve, xSq: L.dot(x, x), cSq: L.dot(cx, cx),
      R90, rv, R90rv, R90orth: isOrth(R90),
      P, p1, p2, px, pc, Porth: isOrth(P),
      N1, N2, N3, g1: gram(N1), g2: gram(N2), g3: gram(N3), n1dot: L.dot(column(N1, 0), column(N1, 1)), n1sq: L.dot(column(N1, 0), column(N1, 0)),
      n2dot: L.dot(column(N2, 0), column(N2, 1)), n3dot: L.dot(column(N3, 0), column(N3, 1)),
      w, wTo, R90w: L.matvec(R90, w),
      u, v, uv: L.dot(u, v), Qu, Qv, QuQv: tidy(L.dot(Qu, Qv)),
      a, b, S, Qa, Qb, dAB: L.norm(L.sub(a, b)), dQ: tidy(L.norm(L.sub(Qa, Qb))), dS: L.norm(L.sub(Sa, Sb)), dSsq: L.dot(L.sub(Sa, Sb), L.sub(Sa, Sb)), Sa, Sb, diff: L.sub(a, b),
    };
  },

  claims: [
    c => JSON.stringify(c.QtQ) === '[[1,0],[0,1]]' && JSON.stringify(c.Qinv) === JSON.stringify(c.Qt) && c.startOrth === false,
    c => c.q11 === 1 && c.q22 === 1 && c.q12 === 0 && Math.abs(c.qDeg - 53.13) < 0.01,
    c => JSON.stringify(c.cx) === '[11,2]' && JSON.stringify(c.rebuilt) === '[5,10]' && JSON.stringify(c.viaSolve) === JSON.stringify(c.cx),
    c => c.xSq === 125 && c.cSq === 125,
    c => JSON.stringify(c.R90) === '[[0,-1],[1,0]]' && JSON.stringify(c.R90rv) === '[-1,3]' && c.R90orth,
    c => c.Porth && JSON.stringify(c.pc) === '[1,-7]',
    c => JSON.stringify(c.g1) === '[[2,0],[0,2]]' && c.n1dot === 0 && c.n1sq === 2,
    c => c.n2dot === 1 && c.n3dot === 0 && JSON.stringify(c.g3) === '[[4,0],[0,0.25]]',
    c => JSON.stringify(c.R90w) === JSON.stringify(c.wTo),
    c => c.uv === 4 && c.QuQv === 4 && JSON.stringify(c.Qu) === '[1,3]' && JSON.stringify(c.Qv) === '[2.8,0.4]',
    c => c.dAB === 5 && c.dQ === 5 && c.dSsq === 73 && Math.abs(c.dS - Math.sqrt(73)) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Maps that only move',
      body: c => md`
A matrix sends the unit vector $(1, 0)$ to its first column and $(0, 1)$ to its second, and the rest of the plane follows. Most matrices stretch some arrows and squeeze others: the matrix $${mat(c.start)}$ makes $(1, 0)$ longer and tilts $(0, 1)$.

Some matrices only **move** the plane rigidly: every arrow keeps its length, and every pair of arrows keeps its angle. Turning a sheet of paper on a table is such a movement.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What must the columns satisfy?',
      body: md`
A 2×2 matrix sends $(1, 0)$ to its first column and $(0, 1)$ to its second.

What must be true of the two columns for the matrix to keep the length of **every** arrow?`,
      options: [
        { text: 'Both columns have length 1 and they are orthogonal to each other', correct: true, why: md`$(1, 0)$ and $(0, 1)$ are unit vectors at a right angle. A map that keeps all lengths and angles must send them to another such pair, and that turns out to be enough.` },
        { text: 'Both columns have length 1; the angle between them is free', why: md`Then $(1, 0)$ and $(0, 1)$ keep their lengths, but other arrows do not. With columns $(1, 0)$ and $(1, 0)$ the arrow $(1, -1)$ is sent to zero.` },
        { text: 'The columns are orthogonal; their lengths are free', misconception: 'orthogonal-needs-unit', why: md`Columns $(2, 0)$ and $(0, 2)$ are orthogonal, and that matrix doubles every length.` },
      ],
      reveal: md`Next you will build such a matrix by hand and watch what it does to a circle.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Keep the circle a circle',
      body: md`
The dotted circle holds all arrows of length 1. The solid curve is where the matrix sends them. Arrows are stretched where the solid curve lies outside the dotted circle and squeezed where it lies inside.

Drag the tips of the two column arrows $q_1$ and $q_2$. Tips snap to steps of 0.2, and $(0.6, 0.8)$ has length exactly 1.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.start, matrixName: 'Q', columnLabels: ['q₁', 'q₂'], editable: true, snap: 0.2, range: 2,
          showDet: false, showUnitCircle: true, animate: false,
          readout: (s, i) => {
            const [a, b] = i.columns;
            return `$\\|q_1\\|$ = **${fmt(Math.hypot(a[0], a[1]), 2)}** · $\\|q_2\\|$ = **${fmt(Math.hypot(b[0], b[1]), 2)}** · $q_1 \\cdot q_2$ = **${fmt(tidy(a[0] * b[0] + a[1] * b[1]), 2)}**`;
          },
          out: (s, i) => ({ moved: Math.hypot(i.matrix[0][0] - 1, i.matrix[1][0], i.matrix[0][1], i.matrix[1][1] - 1) }),
        },
      }),
      goal: 'Build a matrix, other than the one that leaves everything in place, that sends the unit circle exactly onto itself.',
      done: (c, w) => Math.abs(w.singular[0] - 1) < 1e-6 && Math.abs(w.singular[1] - 1) < 1e-6 && w.moved > 1e-6,
      solution: c => ({ matrix: c.Q }),
      feedback: {
        right: md`
The solid curve sits on the dotted circle exactly when both columns have length 1 and their dot product is 0. Then every arrow of length 1 is sent to an arrow of length 1, and by scaling, every arrow keeps its length.

The square grid has been carried along without distortion: it is turned (or flipped over), and its cells are still unit squares.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Orthonormal bases and orthogonal matrices',
      body: c => md`
A basis is **orthonormal** when its vectors all have length 1 and are orthogonal to one another:

$$q_i \cdot q_i = 1, \qquad q_i \cdot q_j = 0 \;\; (i \neq j)$$

Any orthogonal basis, such as one produced by Gram–Schmidt, becomes orthonormal when each vector is divided by its length.

A square matrix $Q$ whose columns [[a:q₁]] and [[e:q₂]] (the two arrows of the figure) form an orthonormal basis is called an **orthogonal matrix**. The entries of $Q^\top Q$ are all the dot products of columns with columns, so the two conditions above say

$$Q^\top Q = I, \qquad\text{that is,}\qquad Q^{-1} = Q^\top$$

The inverse of an orthogonal matrix is its transpose (rows and columns exchanged). For example $Q = ${mat(c.Q)}$ has $Q^{-1} = ${mat(c.Qt)}$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'What an orthogonal matrix preserves',
      body: md`
For any vectors $x$ and $y$ and an orthogonal matrix $Q$:

$$(Qx) \cdot (Qy) = x^\top Q^\top Q\,y = x \cdot y$$

Dot products are unchanged. Lengths and angles are computed from dot products, so $\|Qx\| = \|x\|$, and the angle between $Qx$ and $Qy$ equals the angle between $x$ and $y$. That is the circle staying a circle.

The same fact makes coordinates easy. With respect to an orthonormal basis, the coordinates of $x$ are plain dot products:

$$x = (q_1 \cdot x)\,q_1 + (q_2 \cdot x)\,q_2, \qquad\text{in short } c = Q^\top x$$

No system of equations has to be solved. Each term $(q_i \cdot x)\,q_i$ is the projection of $x$ onto the line through $q_i$.`,
    },
    {
      kind: 'table', phase: 'name', id: 'rotation-matrix-quarter-turn',
      title: 'The rotation matrix',
      body: md`
Turning the plane anticlockwise by an angle $\theta$ sends $(1, 0)$ to $(\cos\theta, \sin\theta)$ and $(0, 1)$ to $(-\sin\theta, \cos\theta)$. These images are the columns of the **rotation matrix**

$$R(\theta) = \begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix}$$

Its columns have length 1 (because $\cos^2\theta + \sin^2\theta = 1$) and are orthogonal, so every rotation matrix is an orthogonal matrix.

Fill in $R(90°)$, the quarter turn, using $\cos 90° = 0$ and $\sin 90° = 1$.`,
      rows: ['row 1', 'row 2'],
      cols: ['column 1', 'column 2'],
      cells: c => c.R90.map(r => r.map(x => ({ value: x, tol: 0.01 }))),
      hints: [md`Column 1 is $(\cos\theta, \sin\theta)$ and column 2 is $(-\sin\theta, \cos\theta)$.`],
      feedback: {
        right: c => md`$R(90°) = ${mat(c.R90)}$: it sends $(1, 0)$ to $(0, 1)$ and $(0, 1)$ to $(-1, 0)$. For example it sends $${vec(c.rv)}$ to $${vec(c.R90rv)}$, which has the same length and is orthogonal to it. The matrix $${mat(c.Q)}$ is a rotation too, with $\cos\theta = ${c.Q[0][0]}$ and $\sin\theta = ${c.Q[1][0]}$, an angle of about ${fmt(c.qDeg, 1)}°.`,
        wrong: md`Put $\cos 90° = 0$ and $\sin 90° = 1$ into the matrix. Mind the minus sign in the top right entry.`,
      },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
Take the basis $q_1 = ${vec(c.q1)}$, $q_2 = ${vec(c.q2)}$. Find the coordinates of $x = ${vec(c.x)}$ with respect to it.`,
      lines: [
        c => md`The basis is orthonormal: $q_1 \cdot q_1 = ${c.q11}$, $q_2 \cdot q_2 = ${c.q22}$ and $q_1 \cdot q_2 = ${c.q12}$.`,
        c => md`First coordinate: $c_1 = q_1 \cdot x = ${terms(c.q1, c.x)} = ${c.cx[0]}$.`,
        c => md`Second coordinate: $c_2 = q_2 \cdot x = ${terms(c.q2, c.x)} = ${c.cx[1]}$.`,
        c => md`Check: $${c.cx[0]}\,q_1 + ${c.cx[1]}\,q_2 = ${vec(c.rebuilt)}$, which is $x$.`,
        c => md`Length is the same in both descriptions: $\|x\|^2 = ${c.x[0]}^2 + ${c.x[1]}^2 = ${c.xSq}$ and $c_1^2 + c_2^2 = ${c.cx[0]}^2 + ${c.cx[1]}^2 = ${c.cSq}$.`,
      ],
      ask: md`For a general basis, finding coordinates means solving a system. Why does one dot product per coordinate suffice here?`,
      options: [
        { text: 'Taking the dot product of x = c₁q₁ + c₂q₂ with q₁ removes the q₂ term (q₁ · q₂ = 0) and leaves c₁ (q₁ · q₁ = 1)', correct: true, why: md`Orthogonality makes the other basis vectors invisible to $q_1$, and unit length means no division is needed. The same happens for $q_2$.` },
        { text: 'Because the transpose of a matrix is always its inverse', misconception: 'transpose-is-inverse', why: md`That holds only for orthogonal matrices. For a general basis matrix $B$, $B^\top B$ is not the identity, and $B^\top x$ does not give the coordinates.` },
        { text: 'Because the vectors q₁ and q₂ are linearly independent', misconception: 'independent-is-orthogonal', why: md`Every basis is independent, and most still require solving a system. The shortcut needs the stronger property: orthogonal and of unit length.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'coordinates-by-dot-products', support: true,
      title: 'Coordinates by dot products',
      body: c => md`
With respect to an orthonormal basis $p_1, p_2$, the coordinates of $x$ are $c_1 = p_1 \cdot x$ and $c_2 = p_2 \cdot x$.

The basis $p_1 = ${vec(c.p1)}$, $p_2 = ${vec(c.p2)}$ is orthonormal. Find the coordinates of $x = ${vec(c.px)}$.`,
      rows: ['value'],
      cols: ['$c_1$', '$c_2$'],
      cells: c => [[{ value: c.pc[0], tol: 0.01 }, { value: c.pc[1], tol: 0.01 }]],
      hints: [c => md`$c_1 = ${terms(c.p1, c.px)}$ and $c_2 = ${terms(c.p2, c.px)}$.`],
      feedback: {
        right: c => md`$c_1 = ${terms(c.p1, c.px)} = ${c.pc[0]}$ and $c_2 = ${terms(c.p2, c.px)} = ${c.pc[1]}$. Indeed $${c.pc[0]}\,p_1 ${c.pc[1] < 0 ? '-' : '+'} ${Math.abs(c.pc[1])}\,p_2 = ${vec(c.px)}$.`,
        wrong: c => md`Take the dot product of $x$ with each basis vector: $c_1 = ${terms(c.p1, c.px)}$ and $c_2 = ${terms(c.p2, c.px)}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-matrix-orthogonal',
      title: 'Which one is orthogonal?',
      body: md`A matrix is orthogonal when $Q^\top Q = I$. Which of these matrices is orthogonal?`,
      options: c => [
        { text: md`$${mat(c.P)}$`, correct: true, why: md`Both columns have length 1 ($0.8^2 + 0.6^2 = 1$) and their dot product is 0, so $Q^\top Q = I$.` },
        { text: md`$${mat(c.N1)}$`, misconception: 'orthogonal-needs-unit', why: md`The columns are orthogonal (dot product ${c.n1dot}), but each has squared length ${c.n1sq}, so $Q^\top Q = ${mat(c.g1)}$. This matrix turns the plane and also enlarges it. Despite the name, an orthogonal matrix needs ortho*normal* columns.` },
        { text: md`$${mat(c.N2)}$`, why: md`The dot product of its columns is ${c.n2dot}, not 0. This matrix slants the plane and changes the angle between arrows.` },
        { text: md`$${mat(c.N3)}$`, misconception: 'orthogonal-needs-unit', why: md`Orthogonal columns of lengths 2 and 0.5: it stretches one direction and squeezes the other, so lengths change.` },
      ],
      hints: [md`Check two things for each matrix: the length of each column, and the dot product of the two columns.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'build-rotation-for-image',
      title: 'Send w where it should go',
      body: c => md`
The dotted arrow is $w = ${vec(c.w)}$ and the solid arrow of the same colour is its image $Qw$. The figure starts with a half turn, which sends $w$ to $(${-c.w[0]}, ${-c.w[1]})$.

Drag the tips of the two column arrows to build an **orthogonal** matrix $Q$ that sends $w$ to $${vec(c.wTo)}$. Tips snap to steps of 0.5.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: [[-1, 0], [0, -1]], matrixName: 'Q', columnLabels: ['q₁', 'q₂'], editable: true, snap: 0.5, range: 3,
          showDet: false, showUnitCircle: true, animate: false,
          vectors: [{ id: 'w', value: c.w, label: 'w', color: 2, draggable: false }],
        },
      }),
      check: (c, w) => {
        const hit = Math.abs(w.images.w[0] - c.wTo[0]) < 1e-9 && Math.abs(w.images.w[1] - c.wTo[1]) < 1e-9;
        const orth = Math.abs(w.singular[0] - 1) < 1e-6 && Math.abs(w.singular[1] - 1) < 1e-6;
        if (hit && orth) return true;
        if (hit) return { ok: false, msg: 'This sends w to the right place, but the matrix is not orthogonal: the unit circle has become an ellipse.' };
        if (orth) return { ok: false, msg: `Orthogonal, but Qw is (${w.images.w.join(', ')}).` };
        return { ok: false, msg: 'Not yet: the columns must be orthonormal and Qw must land on the target.' };
      },
      solution: c => ({ matrix: c.R90 }),
      hints: [c => md`$${vec(c.wTo)}$ has the same length as $${vec(c.w)}$ and is orthogonal to it. Which movement of the plane does that?`, md`A quarter turn anticlockwise: columns $(0, 1)$ and $(-1, 0)$.`],
      feedback: {
        right: c => md`The quarter turn $${mat(c.R90)}$ sends $${vec(c.w)}$ to $${vec(c.wTo)}$. An orthogonal matrix could only ever send $w$ to a vector of the same length, and the target has it. Every 2×2 orthogonal matrix is either a rotation or a reflection (a rotation combined with a mirror flip).`,
        wrong: md`Both columns need length 1 and a right angle between them, and $Qw$ must land on the target.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'dot-product-after-orthogonal',
      title: 'After the map',
      body: c => md`
The matrix $Q = ${mat(c.Q)}$ is orthogonal. The vectors $u = ${vec(c.u)}$ and $v = ${vec(c.v)}$ have dot product $u \cdot v = ${c.uv}$.

What is the dot product $(Qu) \cdot (Qv)$ of their images?`,
      answer: c => ({ value: c.QuQv, tol: 0.01 }),
      hints: [md`You can multiply everything out, or use what an orthogonal matrix does to dot products.`, md`$(Qu) \cdot (Qv) = u^\top Q^\top Q\,v$, and $Q^\top Q = I$.`],
      feedback: {
        right: c => md`It is still ${c.QuQv}. The long way confirms it: $Qu = ${vec(c.Qu)}$, $Qv = ${vec(c.Qv)}$, and $${terms(c.Qu, c.Qv)} = ${c.QuQv}$. Since lengths and angles are built from dot products, they are unchanged as well.`,
        wrong: c => md`$(Qu) \cdot (Qv) = u^\top Q^\top Q\,v = u \cdot v$ because $Q^\top Q = I$. Or compute directly: $Qu = ${vec(c.Qu)}$ and $Qv = ${vec(c.Qv)}$.`,
      },
    },
    {
      kind: 'table', phase: 'transfer', id: 'distances-after-re-expressing-data',
      title: 'Re-expressing a data set',
      body: c => md`
A method that groups data points by their Euclidean distances is run on two points, $a = ${vec(c.a)}$ and $b = ${vec(c.b)}$, which are ${c.dAB} apart.

Before the method runs, every point is multiplied by a matrix. Consider two choices: the orthogonal matrix $Q = ${mat(c.Q)}$, and the matrix $S = ${mat(c.S)}$, which doubles the first feature (a change of its unit).

Give the distance between the two points after each.`,
      rows: ['after $Q$', 'after $S$'],
      cols: ['distance between the two points'],
      cells: c => [[{ value: c.dQ, tol: 0.01 }], [{ value: c.dS, tol: 0.01 }]],
      hints: [c => md`The distance after a matrix $M$ is $\|Ma - Mb\| = \|M(a - b)\|$, and $a - b = ${vec(c.diff)}$.`, md`An orthogonal matrix keeps the length of every vector. For $S$, compute $S(a - b)$ and take its length.`],
      feedback: {
        right: c => md`
After $Q$ the points are $${vec(c.Qa)}$ and $${vec(c.Qb)}$, still ${c.dQ} apart: $\|Q(a - b)\| = \|a - b\|$. After $S$ they are $${vec(c.Sa)}$ and $${vec(c.Sb)}$, at distance $\sqrt{${c.dSsq}} \approx ${fmt(c.dS, 2)}$.

Rotating or reflecting a data set changes its coordinates and none of its distances or angles, so any method based on them gives the same result. Rescaling one feature does change them. This is why an orthonormal basis is a safe way to re-express data, and why the choice of units is not.`,
        wrong: c => md`Work with the difference $a - b = ${vec(c.diff)}$. $Q$ is orthogonal, so the length of $Q(a - b)$ equals the length of $a - b$. $S(a - b) = (${c.S[0][0] * c.diff[0]}, ${c.diff[1]})$: take its length.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-orthonormal-rotations',
      title: 'From memory',
      body: md`Without looking back: what is an orthonormal basis, what defines an orthogonal matrix and what does it preserve, how do you get coordinates in an orthonormal basis, and what is the matrix of a rotation by θ?`,
      model: md`
An orthonormal basis consists of vectors of length 1 that are orthogonal to one another. A square matrix with such columns is an orthogonal matrix: $Q^\top Q = I$, so its inverse is its transpose. It preserves dot products, and therefore lengths and angles.

Coordinates with respect to an orthonormal basis are dot products, $c_i = q_i \cdot x$, or $c = Q^\top x$. The rotation by $\theta$ anticlockwise has columns $(\cos\theta, \sin\theta)$ and $(-\sin\theta, \cos\theta)$, and is an orthogonal matrix.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- An **orthonormal basis** has vectors of length 1, orthogonal to one another. Coordinates in it are dot products: $c_i = q_i \cdot x$.
- An **orthogonal matrix** has orthonormal columns: $Q^\top Q = I$ and $Q^{-1} = Q^\top$.
- It preserves dot products, so lengths, distances and angles are unchanged: $\|Qx\| = \|x\|$.
- The **rotation** by $\theta$ is $R(\theta) = \begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix}$. A 2×2 orthogonal matrix is a rotation or a reflection.
- Orthogonal columns are not enough: they must also have length 1.

Next: one number that tells how much a matrix enlarges or shrinks areas, and whether it can be undone.`,
    },
  ],
};
