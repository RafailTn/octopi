import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.map(tidy).join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.map(tidy).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.map(tidy).join(' \\\\ ')} \\end{pmatrix}`;

export default {
  id: 'mm34-affine-spaces',
  title: 'Affine spaces and affine maps',
  track: 'maths',
  minutes: 14,
  question: 'The solutions of Ax = b usually form a line or plane that misses the origin. What kind of set is that, and what do maps of the form x → Ax + t keep and lose?',
  summary: 'Describe a solution set as a support point plus a direction space, count its dimension, and say which properties an affine map x → Ax + t preserves.',
  prereqs: ['mm03-elimination', 'mm05-basis-rank', 'mm06-linear-maps'],
  sources: [{ book: 'mml', chapter: 2, section: '2.8' }],
  misconceptions: {
    'affine-is-subspace': 'Treating a line or plane that misses the origin as a subspace',
    'null-solves-inhomog': 'Thinking a null-space vector is itself a solution of Ax = b',
    'affine-keeps-lengths': 'Thinking an affine map keeps lengths or angles',
    'affine-nonempty': 'Assuming Ax = b always has a solution',
  },

  setup({ E }) {
    const L = E.linalg;
    const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
    const sub = (a, b) => a.map((v, i) => v - b[i]);
    const lin = (p, q, lam) => p.map((v, i) => (1 - lam) * v + lam * q[i]);

    // Hook and explore: one equation in two unknowns.
    const A1 = [[1, 2]], rhs1 = 4;
    const x0 = [4, 0], dirN = [-2, 1];
    const sa = [4, 0], sb = [0, 2];
    const sumAB = [sa[0] + sb[0], sa[1] + sb[1]];
    const diffAB = sub(sa, sb);
    const Aof = x => x[0] + 2 * x[1];
    const goalD = [-4, 2];

    // Worked example: two equations, three unknowns.
    const A = [[1, 0, 2], [0, 1, -1]], b = [3, 1];
    const aug = A.map((r, i) => [...r, b[i]]);
    const rr = L.rref(aug);
    const xp = [3, 1, 0];
    const nul = L.nullSpace(A)[0];
    const rankA = L.rank(A);
    const dimSol = A[0].length - rankA;
    const lam = 2;
    const xCheck = xp.map((v, i) => v + lam * nul[i]);
    const AxCheck = L.matvec(A, xCheck).map(tidy);
    const Axp = L.matvec(A, xp).map(tidy);
    const Anul = L.matvec(A, nul).map(tidy);

    // Practice: dimension of the solution set.
    const P1 = [[1, 2, 0, 1], [0, 0, 1, 3]], P1b = [2, 5];
    const P1dim = P1[0].length - L.rank(P1);
    const P2 = [[1, 0, 2, 0, 1], [0, 1, 1, 0, 2], [1, 1, 3, 0, 3]], P2b = [1, 2, 3];
    const P2rank = L.rank(P2);
    const P2dim = P2[0].length - P2rank;
    const P2augRank = L.rank(P2.map((r, i) => [...r, P2b[i]]));

    // Inconsistent system.
    const Q = [[1, 1], [2, 2]], Qb = [1, 5];
    const Qrank = L.rank(Q), QaugRank = L.rank(Q.map((r, i) => [...r, Qb[i]]));

    // Affine map in the figure.
    const M = [[1, 0.5], [0, 1]];
    const q0 = [1, 1], step = [0.5, 0.25];
    const target = [3, 0];
    const tNeeded = sub(target, L.matvec(M, q0));
    const pts = i => [q0[0] + i * step[0], q0[1] + i * step[1]];
    const img = (x, t) => L.matvec(M, x).map((v, i) => v + t[i]);
    const gapBefore = Math.hypot(step[0], step[1]);
    const gapAfter = Math.hypot(...L.matvec(M, step));
    const imgOrigin0 = img([0, 0], [1, 0]);

    // Midpoint and quarter point.
    const p = [2, 0], q = [6, 4], tt = [1, -1];
    const fp = img(p, tt), fq = img(q, tt);
    const quarter = lin(fp, fq, 0.25);
    const quarterDirect = img(lin(p, q, 0.25), tt);

    // Composition of two affine layers.
    const A1m = [[1, 2], [0, 1]], t1 = [1, -1];
    const A2m = [[2, 0], [1, 1]], t2 = [0, 3];
    const comp = L.matmul(A2m, A1m);
    const compT = L.matvec(A2m, t1).map((v, i) => v + t2[i]);
    const xin = [1, 2];
    const step1 = L.matvec(A1m, xin).map((v, i) => v + t1[i]);
    const twoLayers = L.matvec(A2m, step1).map((v, i) => v + t2[i]);
    const oneLayer = L.matvec(comp, xin).map((v, i) => v + compT[i]);

    return {
      A1, rhs1, x0, dirN, sa, sb, sumAB, diffAB, goalD, Aof, AsumAB: Aof(sumAB), AdiffAB: Aof(diffAB),
      A, b, aug, rr, xp, nul, rankA, dimSol, lam, xCheck, AxCheck, Axp, Anul,
      P1, P1b, P1dim, P1rank: L.rank(P1), P2, P2b, P2rank, P2dim, P2augRank,
      Q, Qb, Qrank, QaugRank,
      M, q0, step, target, tNeeded, pts, img, gapBefore, gapAfter, imgOrigin0,
      p, q, tt, fp, fq, quarter, quarterDirect,
      A1m, t1, A2m, t2, comp, compT, xin, step1, twoLayers, oneLayer, dot,
    };
  },

  claims: [
    // one equation, two unknowns
    c => c.AsumAB === 2 * c.rhs1 && c.AdiffAB === 0 && c.Aof(c.sa) === 4 && c.Aof(c.sb) === 4,
    c => c.Aof(c.x0) === 4 && c.Aof(c.dirN) === 0 && c.goalD[0] === 2 * c.dirN[0] && c.goalD[1] === 2 * c.dirN[1],
    // worked example
    c => c.rankA === 2 && c.dimSol === 1,
    c => JSON.stringify(c.Axp) === JSON.stringify(c.b) && JSON.stringify(c.Anul) === '[0,0]',
    c => Math.abs(c.nul[2]) === 1 && Math.abs(c.nul[0]) === 2 && Math.abs(c.nul[1]) === 1 && c.nul[0] * c.nul[2] === -2,
    c => JSON.stringify(c.AxCheck) === JSON.stringify(c.b),
    // practice
    c => c.P1dim === 2 && c.P1rank === 2,
    c => c.P2rank === 2 && c.P2dim === 3 && c.P2augRank === 2,
    c => c.Qrank === 1 && c.QaugRank === 2,
    // affine map figure
    c => JSON.stringify(c.tNeeded) === '[1.5,-1]' && JSON.stringify(c.img(c.q0, c.tNeeded)) === JSON.stringify(c.target),
    c => Math.abs(c.gapBefore - c.gapAfter) > 0.01 && JSON.stringify(c.imgOrigin0) === '[1,0]',
    c => c.quarter.every((v, i) => Math.abs(v - c.quarterDirect[i]) < 1e-9),
    // composition
    c => JSON.stringify(c.compT) === '[2,3]' && c.twoLayers.every((v, i) => Math.abs(v - c.oneLayer[i]) < 1e-9),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A set that misses the origin',
      body: c => md`
Consider one equation in two unknowns:

$$x_1 + 2x_2 = ${c.rhs1}$$

Two of its solutions are $a = ${vec(c.sa)}$ and $b = ${vec(c.sb)}$. Add them: $a + b = ${vec(c.sumAB)}$, and plugging that in gives $${c.AsumAB}$, not ${c.rhs1}. Subtract them: $a - b = ${vec(c.diffAB)}$ gives $${c.AdiffAB}$.

So the solutions are not closed under addition, which means they are not a vector subspace. Yet they form a neat line. What exactly is that set?`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What do differences do?',
      body: c => md`
Take **any** two solutions of $x_1 + 2x_2 = ${c.rhs1}$ and subtract one from the other.

What equation does the difference satisfy?`,
      options: c => [
        { text: 'x₁ + 2x₂ = 0', correct: true, why: md`Each solution gives ${c.rhs1} on the left; subtracting gives $${c.rhs1} - ${c.rhs1} = 0$. The differences solve the equation with right-hand side zero.` },
        { text: `x₁ + 2x₂ = ${c.rhs1} again`, why: md`That would need $${c.rhs1} - ${c.rhs1} = ${c.rhs1}$. A difference cancels the right-hand side.` },
        { text: `x₁ + 2x₂ = ${2 * c.rhs1}`, misconception: 'slip', why: md`$${2 * c.rhs1}$ is what a **sum** of two solutions gives, not a difference.` },
      ],
      reveal: md`Differences of solutions solve the homogeneous equation $Ax = 0$, which you know is a subspace. Next you will see where that leaves the solution set.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Two solutions, one difference',
      body: md`
The solid line is every solution of $x_1 + 2x_2 = 4$. The dashed line through the origin is every solution of $x_1 + 2x_2 = 0$.

The two sliders pick a solution $p_s$ and a solution $p_t$ on the solid line. The short arrow from the origin is their difference $d = p_t - p_s$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 's', label: 'position of p_s', min: -2, max: 2, step: 0.5, value: 0 },
            { id: 't', label: 'position of p_t', min: -2, max: 2, step: 0.5, value: 0 },
          ],
          view: s => {
            const ps = [c.x0[0] + s.s * c.dirN[0], c.x0[1] + s.s * c.dirN[1]];
            const pt = [c.x0[0] + s.t * c.dirN[0], c.x0[1] + s.t * c.dirN[1]];
            const d = [pt[0] - ps[0], pt[1] - ps[1]];
            return {
              x: [-9, 9], y: [-4, 6], xLabel: 'x₁', yLabel: 'x₂',
              curves: [
                { fn: x => (4 - x) / 2, label: 'solutions of Ax = 4', color: 0 },
                { fn: x => -x / 2, label: 'solutions of Ax = 0', color: 1, dash: true },
              ],
              segments: [{ x1: 0, y1: 0, x2: d[0], y2: d[1], color: 3, width: 3 }],
              points: [
                { xs: [ps[0]], ys: [ps[1]], color: 0, label: 'p_s', r: 5 },
                { xs: [pt[0]], ys: [pt[1]], color: 4, label: 'p_t', r: 5, ring: true },
              ],
              readout: md`$A p_s = ${num(c.Aof(ps))}$, $A p_t = ${num(c.Aof(pt))}$, and the difference $d = ${vec(d)}$ has $A d = ${num(c.Aof(d))}$.`,
              out: { dx: d[0], dy: d[1] },
            };
          },
        },
      }),
      goal: c => `Choose p_s and p_t so that their difference is d = ${vec(c.goalD)}.`,
      done: (c, w) => Math.abs(w.dx - c.goalD[0]) < 1e-9 && Math.abs(w.dy - c.goalD[1]) < 1e-9,
      solution: () => ({ s: 0, t: 2 }),
      feedback: {
        right: c => md`
The difference $${vec(c.goalD)}$ lies on the dashed line: $A d = 0$. However you slide $p_s$ and $p_t$, $d$ stays on that line, because both solutions give the same right-hand side.

Every solution is therefore one fixed solution plus something from the dashed line: the solid line is the dashed line **shifted**.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Affine subspaces',
      body: c => md`
An **affine subspace** is a subspace shifted away from the origin:

$$L = \qa{x_0} + \qb{U} = \{\,\qa{x_0} + u : u \in \qb{U}\,\}$$

Here $\qb{U}$ is a vector subspace, called the **direction space**, and $\qa{x_0}$ is any point of $L$, called a **support point**. In the figure the dashed line is $\qb{U}$ and the solid line is $L$.

Choose a basis $(b_1, \dots, b_k)$ of $\qb{U}$ and every point of $L$ has a unique **parametric** form:

$$x = \qa{x_0} + \lambda_1 b_1 + \dots + \lambda_k b_k$$

The dimension of $L$ is $k = \dim \qb{U}$. If $\qa{x_0}$ lies in $\qb{U}$ then $L = \qb{U}$; otherwise $L$ does not contain $0$ and is not a subspace.

**Solution sets.** For $Ax = b$ with $A$ of size $m \times n$: if there is a solution $x_p$, the whole solution set is $\qa{x_p} + \qb{\ker A}$, with dimension $n - \operatorname{rank} A$. If there is none, the set is empty. Any support point works equally well: here $${vec(c.x0)}$ is one, and so is $${vec(c.sb)}$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Affine maps',
      body: c => md`
A linear map sends $0$ to $0$. Add a fixed shift after it and you get an **affine map**:

$$\varphi(x) = \qa{A}\,x + \qb{t}$$

where $\qa{A}$ is a matrix (the linear part) and $\qb{t}$ is the **translation vector**. Both are uniquely determined by $\varphi$: $\qb{t} = \varphi(0)$.

What survives:

- **Lines go to lines.** The line $x_0 + \lambda u$ goes to $\varphi(x_0) + \lambda\,\qa{A}u$. More generally an affine subspace goes to an affine subspace (or a lower-dimensional one if $\qa{A}$ flattens its direction).
- **Ratios along a line.** Because $\varphi((1-\lambda)p + \lambda q) = (1-\lambda)\varphi(p) + \lambda\varphi(q)$, midpoints go to midpoints and equally spaced points stay equally spaced.
- **Parallel lines stay parallel** when $\qa{A}$ is invertible, since both get the direction $\qa{A}u$.

What does not survive: the origin moves to $\qb{t}$, $\varphi(x + y) \neq \varphi(x) + \varphi(y)$, and lengths and angles change whenever $\qa{A}$ changes them.`,
    },
    {
      kind: 'predict', phase: 'name',
      title: 'Five equally spaced points',
      body: c => md`
Five points lie on a line at equal spacing, starting at ${vec(c.q0)} and moving by ${vec(c.step)} each time. Apply the affine map $\varphi(x) = Mx + t$ to each, with the shear $M = ${mat(c.M)}$ and some shift $t$.

What do the five image points look like?`,
      options: [
        { text: 'On one line, equally spaced (the gap may differ from the original gap)', correct: true, why: md`The image of the line is a line, and ratios along it are kept, so equal steps stay equal. The size of the step is set by $M$ times the original step, so it can change.` },
        { text: 'On one line, but with unequal gaps', misconception: 'affine-keeps-lengths', why: md`Lines stay lines and ratios along them are kept: every step is $M$ times the same step vector, so every gap is the same.` },
        { text: 'On a curve', why: md`An affine map is linear plus a constant. The points $q + i\,\text{step}$ go to $Mq + t + i\,M\text{step}$, which is again a line.` },
      ],
      reveal: md`Test it, and watch where the origin goes.`,
    },
    {
      kind: 'interact', phase: 'name', id: 'affine-translate-target',
      title: 'Choose the translation',
      body: c => md`
The dots labelled *original* are five equally spaced points; the dots labelled *image* are where they go under $\varphi(x) = Mx + t$ with $M = ${mat(c.M)}$.

Set the translation $t$ so that the image of the first point, ${vec(c.q0)}, lands on the marked target ${vec(c.target)}.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'tx', label: 't₁', min: -3, max: 3, step: 0.5, value: 0 },
            { id: 'ty', label: 't₂', min: -3, max: 3, step: 0.5, value: 0 },
          ],
          view: s => {
            const t = [s.tx, s.ty];
            const orig = [0, 1, 2, 3, 4].map(c.pts);
            const imgs = orig.map(x => c.img(x, t));
            const gaps = imgs.slice(1).map((v, i) => Math.hypot(v[0] - imgs[i][0], v[1] - imgs[i][1]));
            return {
              x: [-1, 6], y: [-3, 4], xLabel: 'x₁', yLabel: 'x₂',
              segments: [
                { x1: orig[0][0], y1: orig[0][1], x2: orig[4][0], y2: orig[4][1], dash: true, color: 1 },
                { x1: imgs[0][0], y1: imgs[0][1], x2: imgs[4][0], y2: imgs[4][1], color: 0 },
              ],
              points: [
                { xs: orig.map(v => v[0]), ys: orig.map(v => v[1]), color: 1, label: 'original', ring: true, r: 5 },
                { xs: imgs.map(v => v[0]), ys: imgs.map(v => v[1]), color: 0, label: 'image', r: 4 },
                { xs: [t[0]], ys: [t[1]], color: 3, label: 'image of origin', r: 5 },
                { x: c.target[0], y: c.target[1], text: '✕ target' },
              ],
              readout: md`The origin goes to $t = ${vec(t)}$. The four gaps between neighbouring images are ${gaps.map(g => num(g, 2)).join(', ')}, against ${num(c.gapBefore, 2)} originally.`,
              out: { ix: imgs[0][0], iy: imgs[0][1] },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.ix - c.target[0]) < 1e-9 && Math.abs(w.iy - c.target[1]) < 1e-9
        ? true : { ok: false, msg: 'The first filled dot is not on the target yet. It is at M·(1, 1) + t.' }),
      solution: c => ({ tx: c.tNeeded[0], ty: c.tNeeded[1] }),
      hints: [c => md`Without a shift the first point goes to $M${vec(c.q0)} = ${vec(c.img(c.q0, [0, 0]))}$. How far must $t$ move it to reach the target?`],
      feedback: {
        right: c => md`Needed shift: target minus $M q$, so $t = ${vec(c.tNeeded)}$. Whatever you choose, the gaps between neighbouring images stay equal to each other: the shear changes the gap from ${fmt(c.gapBefore, 2)} to ${fmt(c.gapAfter, 2)}, but equally for every pair, and the translation does not touch the gaps.`,
      },
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Describe all solutions of $Ax = b$ with $A = ${mat(c.A)}$ and $b = ${col(c.b)}$.`,
      lines: [
        c => md`Row-reduce the augmented matrix $[A \mid b]$. Its reduced form is $${mat(c.rr.R)}$, with pivots in columns 1 and 2. So $\operatorname{rank} A = ${c.rankA}$ and $x_3$ is free.`,
        c => md`A **particular solution**: set the free variable $x_3 = 0$ and read off $x_1 = ${c.xp[0]}$, $x_2 = ${c.xp[1]}$. So $x_p = ${vec(c.xp)}$, and indeed $Ax_p = ${vec(c.Axp)} = b$.`,
        c => md`The **direction space** is $\ker A$: solve $Ax = 0$ with $x_3 = 1$. The first row gives $x_1 = -2$, the second $x_2 = 1$, so $n = ${vec(c.nul)}$ and $An = ${vec(c.Anul)}$.`,
        c => md`Solution set: $\{\,${vec(c.xp)} + \lambda ${vec(c.nul)} : \lambda \in \mathbb{R}\,\}$, a **line** in $\mathbb{R}^3$ of dimension $3 - ${c.rankA} = ${c.dimSol}$.`,
        c => md`Check with $\lambda = ${c.lam}$: $x = ${vec(c.xCheck)}$ gives $Ax = ${vec(c.AxCheck)} = b$.`,
      ],
      ask: md`Why can any multiple of $n$ be added to $x_p$ without leaving the solution set?`,
      options: [
        { text: 'A(x_p + λn) = b + λ·0 = b, because n solves the homogeneous system Ax = 0', correct: true, why: md`$A$ sends $x_p$ to $b$ and $\lambda n$ to zero, so the sum goes to $b$. This is the same cancellation you saw in the figure.` },
        { text: 'Because n is itself a solution of Ax = b', misconception: 'null-solves-inhomog', why: md`$An = 0$, not $b$, and $b \neq 0$ here. If $n$ solved $Ax = b$, the solution set would not need $x_p$.` },
        { text: 'Because the solution set is a vector subspace, closed under multiples', misconception: 'affine-is-subspace', why: md`It is not: $0$ is not a solution since $A0 = 0 \neq b$. Only the direction space $\ker A$ is closed under multiples; the solution set is that subspace shifted by $x_p$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'affine-dim-support', support: true,
      body: c => md`
The system $Ax = b$ with $A = ${mat(c.P1)}$ and $b = ${col(c.P1b)}$ has a solution. The matrix has ${c.P1[0].length} unknowns and rank ${c.P1rank}.

What is the **dimension** of the solution set (the number of free parameters in its parametric form)?`,
      answer: c => ({ value: c.P1dim, tol: 0.01 }),
      hints: [md`The dimension of a solution set is the dimension of its direction space $\ker A$: unknowns minus rank.`],
      feedback: {
        right: c => md`$${c.P1[0].length} - ${c.P1rank} = ${c.P1dim}$. The solution set is a plane in $\mathbb{R}^{${c.P1[0].length}}$, not through the origin because $b \neq 0$.`,
        wrong: c => md`Count unknowns (${c.P1[0].length}) minus rank (${c.P1rank}).`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'affine-dim-rank',
      body: c => md`
Let $A = ${mat(c.P2)}$ and $b = ${col(c.P2b)}$. This system is consistent (it has solutions).

What is the dimension of its solution set? Check whether the three rows are independent first.`,
      answer: c => ({ value: c.P2dim, tol: 0.01 }),
      hints: [md`Add the first two rows and compare with the third.`, c => md`The rank is ${c.P2rank}, not 3. Unknowns minus rank.`],
      feedback: {
        right: c => md`The third row is the sum of the first two, so $\operatorname{rank} A = ${c.P2rank}$ and the dimension is $5 - ${c.P2rank} = ${c.P2dim}$. Counting rows instead of the rank would have given ${5 - 3}.`,
        wrong: c => md`The rows are not independent: row 3 is row 1 plus row 2, so the rank is ${c.P2rank}. The dimension is the number of unknowns minus the rank.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'affine-empty',
      body: c => md`
Solve $Ax = b$ with $A = ${mat(c.Q)}$ and $b = ${col(c.Qb)}$.

What is the solution set?`,
      options: c => [
        { text: 'Empty: there is no solution', correct: true, why: md`$\operatorname{rank} A = ${c.Qrank}$ but the augmented matrix $[A \mid b]$ has rank $${c.QaugRank}$. The second equation says $2(x_1 + x_2) = ${c.Qb[1]}$ while the first says $x_1 + x_2 = ${c.Qb[0]}$, which cannot both hold.` },
        { text: 'A line, since rank 1 in two unknowns leaves one free parameter', misconception: 'affine-nonempty', why: md`That count only applies **if** a solution exists. Here the right-hand side is not compatible with the rows, so there is nothing to shift.` },
        { text: 'A single point', why: md`A single point needs rank 2. This matrix has rank 1, and in any case no point satisfies both equations.` },
      ],
      hints: [md`Compare the rank of $A$ with the rank of $[A \mid b]$.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'affine-quarter-point',
      title: 'A quarter of the way',
      body: c => md`
An affine map $\varphi$ sends $p = ${vec(c.p)}$ to $\varphi(p) = ${vec(c.fp)}$ and $q = ${vec(c.q)}$ to $\varphi(q) = ${vec(c.fq)}$.

The point $r$ lies on the segment from $p$ to $q$, one quarter of the way from $p$. Give the **second coordinate** of $\varphi(r)$.`,
      answer: c => ({ value: c.quarter[1], tol: 0.01 }),
      hints: [md`Ratios along a line are preserved: $\varphi(r)$ is also one quarter of the way from $\varphi(p)$ to $\varphi(q)$.`],
      feedback: {
        right: c => md`$\varphi(r) = \varphi(p) + \tfrac14(\varphi(q) - \varphi(p)) = ${vec(c.quarter)}$. You never needed $A$ or $t$ separately, only that $\varphi$ is affine.`,
        wrong: c => md`Move a quarter of the way from $\varphi(p) = ${vec(c.fp)}$ towards $\varphi(q) = ${vec(c.fq)}$: add $\tfrac14$ of their difference.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'affine-composition',
      title: 'Two layers without a nonlinearity',
      body: c => md`
Two affine layers are applied one after the other: $\varphi_1(x) = A_1x + t_1$ with $A_1 = ${mat(c.A1m)}$, $t_1 = ${col(c.t1)}$, then $\varphi_2(y) = A_2y + t_2$ with $A_2 = ${mat(c.A2m)}$, $t_2 = ${col(c.t2)}$.

The composition $\varphi_2 \circ \varphi_1$ is again affine, of the form $Cx + s$. What is the **second component** of its translation vector $s$?`,
      answer: c => ({ value: c.compT[1], tol: 0.01 }),
      hints: [md`$\varphi_2(\varphi_1(x)) = A_2(A_1x + t_1) + t_2$. Collect the terms that do not contain $x$.`],
      feedback: {
        right: c => md`Expanding gives $A_2A_1x + (A_2t_1 + t_2)$, so $C = ${mat(c.comp)}$ and $s = A_2t_1 + t_2 = ${col(c.compT)}$. Stacking affine layers with no nonlinearity in between therefore collapses to a single affine layer.`,
        wrong: c => md`The first translation is also passed through $A_2$: $s = A_2t_1 + t_2$, not $t_1 + t_2$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-affine',
      title: 'From memory',
      body: md`Without looking back: what is an affine subspace, what is the solution set of $Ax = b$, and what does an affine map keep and lose?`,
      model: md`
An affine subspace is a point $x_0$ plus a vector subspace $U$: $L = x_0 + U$. It is a subspace only if it contains $0$. The solutions of $Ax = b$ are empty or a particular solution plus $\ker A$, an affine subspace of dimension $n - \operatorname{rank} A$.

An affine map $x \mapsto Ax + t$ sends lines to lines and keeps ratios along a line and parallelism (for invertible $A$). It moves the origin to $t$ and is not linear, and it can change lengths and angles.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- An **affine subspace** is $x_0 + U$: a support point plus a direction space. It is a subspace only when it contains the origin.
- Solutions of $Ax = b$ are empty or $x_p + \ker A$, of dimension $n - \operatorname{rank} A$. Differences of solutions lie in $\ker A$.
- An **affine map** $\varphi(x) = Ax + t$ keeps lines, parallelism (for invertible $A$) and ratios along lines; it moves the origin to $t$.
- Composing affine maps gives an affine map: $(A_2, t_2) \circ (A_1, t_1) = (A_2A_1,\ A_2t_1 + t_2)$.

Next: norms and inner products, which add lengths and angles to this picture.`,
    },
  ],
};
