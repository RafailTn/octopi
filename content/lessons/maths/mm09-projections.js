import { md, fmt } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.join(', ')})`;
const par = x => (x < 0 ? `(${x})` : `${x}`);
const terms = (a, b) => a.map((x, i) => `${par(x)} \\cdot ${par(b[i])}`).join(' + ');
// Both axes of the hunting figure share one scale: plot area is 578 x 356 px.
const ASPECT = 578 / 356;

export default {
  id: 'mm09-projections',
  title: 'Orthogonal projections and Gram–Schmidt',
  track: 'maths',
  minutes: 15,
  question: 'A vector does not lie in a given line or plane. Which vector in that line or plane is closest to it, and how do you compute it?',
  summary: 'Project a vector onto a line and onto a subspace, check the result by the right angle its residual makes, and turn a basis into an orthogonal one with the Gram–Schmidt method.',
  prereqs: ['mm05-basis-rank', 'mm08-angles-orthogonality'],
  sources: [{ book: 'mml', chapter: 3, section: '3.8' }],
  misconceptions: {
    'projections-add-any-basis': 'Adding the separate projections onto basis vectors that are not orthogonal to each other',
    'projection-twice-shrinks': 'Expecting a second projection onto the same line to shorten the vector again',
  },

  setup({ E }) {
    const L = E.linalg;
    const onto = (a, b) => { const lam = L.dot(a, b) / L.dot(a, a); const p = L.scale(a, lam); return { lam, p, r: L.sub(b, p) }; };
    const clean = v => v.map(tidy);

    // The running picture: b and the line through a.
    const a = [2, 1], b = [3, 4];
    const pr = onto(a, b);
    const bLen = L.norm(b);
    const below = [b[0], (b[0] * a[1]) / a[0]];
    const swung = L.scale(a, bLen / L.norm(a));
    const dist = q => L.norm(L.sub(b, q));
    const again = onto(a, pr.p);
    const bOrth = [-1, 2];

    // Worked example: a plane in three dimensions.
    const b1 = [1, 1, 0], b2 = [2, 0, 1], eb = [4, 2, 4];
    const gs = onto(b1, b2);
    const u1 = b1, u2 = gs.r;
    const p1 = onto(u1, eb), p2 = onto(u2, eb);
    const ep = L.add(p1.p, p2.p), er = L.sub(eb, ep);
    const eng = L.project(eb, [b1, b2]);
    const q = L.gramSchmidt([b1, b2]);
    const n1 = onto(b1, eb), n2 = onto(b2, eb);
    const naive = clean(L.add(n1.p, n2.p));

    // Supported practice: a line in the plane.
    const sa = [1, 2], sb = [4, 3];
    const sp = onto(sa, sb);

    // Gram-Schmidt in the plane.
    const g1 = [3, 1], g2 = [2, 4];
    const gp = onto(g1, g2);

    // A basis that is not orthogonal: solve the two conditions.
    const n_b1 = [1, 0, 1], n_b2 = [0, 1, 1], nb = [1, 2, 6];
    const nProj = L.project(nb, [n_b1, n_b2]);
    const nLam = clean(nProj.coords), nP = clean(nProj.p), nR = clean(nProj.residual);
    const G = [[L.dot(n_b1, n_b1), L.dot(n_b1, n_b2)], [L.dot(n_b2, n_b1), L.dot(n_b2, n_b2)]];
    const rhs = [L.dot(n_b1, nb), L.dot(n_b2, nb)];

    // Transfer: the best multiple of a template.
    const tmpl = [2, 1, 2], meas = [7, 3, 5];
    const tp = onto(tmpl, meas);

    return {
      a, b, lam: pr.lam, p: pr.p, r: pr.r, rLen: L.norm(pr.r), ab: L.dot(a, b), aa: L.dot(a, a), rDotA: L.dot(pr.r, a),
      bLen, pLen: L.norm(pr.p), below, swung, dP: dist(pr.p), dBelow: dist(below), dSwung: dist(swung), againP: again.p,
      bOrth, bOrthDot: L.dot(bOrth, a),
      b1, b2, eb, gsCoef: gs.lam, b2u1: L.dot(b2, u1), u1u1: L.dot(u1, u1), u1, u2, u1u2: L.dot(u1, u2), u2u2: L.dot(u2, u2),
      ebu1: L.dot(eb, u1), ebu2: L.dot(eb, u2), c1: p1.lam, c2: p2.lam, part1: p1.p, part2: p2.p, ep, er,
      erU1: L.dot(er, u1), erU2: L.dot(er, u2), erB2: L.dot(er, b2),
      engP: clean(eng.p), engCoords: clean(eng.coords),
      qPar1: Math.abs(L.dot(q[0], u1)) / L.norm(u1), qPar2: Math.abs(L.dot(q[1], u2)) / L.norm(u2), qCount: q.length,
      naive, b1b2: L.dot(b1, b2),
      sa, sb, sab: L.dot(sa, sb), saa: L.dot(sa, sa), sLam: sp.lam, sP: sp.p, sR: sp.r, sRa: L.dot(sp.r, sa),
      g1, g2, g21: L.dot(g2, g1), g11: L.dot(g1, g1), gCoef: gp.lam, gU2: gp.r, gCheck: L.dot(gp.r, g1),
      n_b1, n_b2, nb, nLam, nP, nR, G, rhs, nR1: L.dot(nR, n_b1), nR2: L.dot(nR, n_b2),
      tmpl, meas, tLam: tp.lam, tP: tp.p, tR: tp.r, tRLen: L.norm(tp.r), tDot: L.dot(tmpl, meas), tSq: L.dot(tmpl, tmpl),
    };
  },

  claims: [
    c => c.ab === 10 && c.aa === 5 && c.lam === 2 && JSON.stringify(c.p) === '[4,2]' && JSON.stringify(c.r) === '[-1,2]' && c.rDotA === 0,
    c => c.bLen === 5 && c.pLen < c.bLen && Math.abs(c.rLen - Math.sqrt(5)) < 1e-12,
    c => c.dP < c.dBelow && c.dP < c.dSwung && Math.abs(c.dP - c.rLen) < 1e-12 && c.dBelow === 2.5,
    c => JSON.stringify(c.againP) === JSON.stringify(c.p) && c.bOrthDot === 0,
    c => c.gsCoef === 1 && JSON.stringify(c.u2) === '[1,-1,1]' && c.u1u2 === 0 && c.u1u1 === 2 && c.u2u2 === 3,
    c => c.c1 === 3 && c.c2 === 2 && JSON.stringify(c.ep) === '[5,1,2]' && JSON.stringify(c.er) === '[-1,1,2]',
    c => c.erU1 === 0 && c.erU2 === 0 && c.erB2 === 0,
    c => JSON.stringify(c.engP) === JSON.stringify(c.ep) && JSON.stringify(c.engCoords) === '[1,2]',
    c => c.qCount === 2 && Math.abs(c.qPar1 - 1) < 1e-9 && Math.abs(c.qPar2 - 1) < 1e-9,
    c => c.b1b2 !== 0 && JSON.stringify(c.naive) !== JSON.stringify(c.ep),
    c => c.sab === 10 && c.saa === 5 && c.sLam === 2 && JSON.stringify(c.sP) === '[2,4]' && c.sRa === 0,
    c => c.gCoef === 1 && JSON.stringify(c.gU2) === '[-1,3]' && c.gCheck === 0,
    c => JSON.stringify(c.G) === '[[2,1],[1,2]]' && JSON.stringify(c.rhs) === '[7,8]' && JSON.stringify(c.nLam) === '[2,3]' && JSON.stringify(c.nP) === '[2,3,5]',
    c => c.nR1 === 0 && c.nR2 === 0,
    c => c.tDot === 27 && c.tSq === 9 && c.tLam === 3 && JSON.stringify(c.tP) === '[6,3,6]' && Math.abs(c.tRLen - Math.SQRT2) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'The closest point on a line',
      body: c => md`
The arrow $a = ${vec(c.a)}$ sets a direction. All its multiples $t\,a$ form a line through the origin.

The vector $b = ${vec(c.b)}$ is not on that line: it is not a multiple of $a$.

Suppose you may only use vectors on the line, and you want the one that is **closest** to $b$: the multiple of $a$ that approximates $b$ with the smallest possible error.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Where is it?',
      body: c => md`
A line through the origin runs along $a = ${vec(c.a)}$. The vector $b = ${vec(c.b)}$ lies off the line.

Which point of the line is closest to $b$?`,
      options: c => [
        { text: 'The point where the connection from b meets the line at a right angle', correct: true, why: md`Any other point of the line is the far corner of a right-angled triangle whose shortest side is that perpendicular connection, so it is further away.` },
        { text: `The point straight below b, at ${vec(c.below)}`, why: md`"Straight below" depends on how the axes happen to be drawn. That point is at distance ${fmt(c.dBelow, 2)} from $b$; a closer one exists.` },
        { text: 'The point of the line that is as far from the origin as b is, as if b were swung down onto the line', misconception: 'projection-is-rotation', why: md`Swinging $b$ onto the line keeps its length, ${c.bLen}, but lands at distance ${fmt(c.dSwung, 2)} from $b$. The closest point is nearer to the origin than that.` },
      ],
      reveal: md`Next you will slide a point along the line and watch its distance from $b$.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Slide along the line',
      body: c => md`
The long line holds all multiples of $a = ${vec(c.a)}$; the thick stub on it is $a$ itself. The slider moves the point $t\,a$ along the line. The dashed segment connects that point to $b = ${vec(c.b)}$.

The readout gives the length of the segment, and the dot product of the segment with $a$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          width: 640, height: 400,
          controls: [{ id: 't', label: 't', min: -1, max: 3, step: 0.25, value: 0.5 }],
          view: s => {
            const pt = [s.t * c.a[0], s.t * c.a[1]], seg = [c.b[0] - pt[0], c.b[1] - pt[1]];
            const d = Math.hypot(seg[0], seg[1]), dotA = seg[0] * c.a[0] + seg[1] * c.a[1];
            return {
              x: [-3, -3 + 6 * ASPECT], y: [-1, 5],
              curves: [{ x: [-4 * c.a[0], 5 * c.a[0]], y: [-4 * c.a[1], 5 * c.a[1]], color: 1, width: 2 }],
              segments: [
                { x1: 0, y1: 0, x2: c.b[0], y2: c.b[1], color: 0, width: 2.4 },
                { x1: 0, y1: 0, x2: c.a[0], y2: c.a[1], color: 1, width: 4.5 },
                { x1: pt[0], y1: pt[1], x2: c.b[0], y2: c.b[1], color: 3, width: 2.2, dash: '5 4' },
              ],
              points: [{ x: c.b[0], y: c.b[1], color: 0, r: 5 }, { x: c.a[0], y: c.a[1], color: 1, r: 4 }, { x: pt[0], y: pt[1], color: 2, r: 7 }],
              texts: [
                { x: c.b[0], y: c.b[1], text: `b ${vec(c.b)}`, dx: 9, dy: -8 },
                { x: c.a[0], y: c.a[1], text: 'a', dx: 4, dy: 18 },
                { x: pt[0], y: pt[1], text: 't·a', dx: 10, dy: 20 },
              ],
              readout: `$t$ = ${s.t} · point $t\\,a$ = (${fmt(pt[0], 2)}, ${fmt(pt[1], 2)}) · distance to $b$ = **${fmt(d, 2)}** · $(b - t\\,a) \\cdot a$ = **${fmt(dotA, 2)}**`,
              out: { d, dotA },
            };
          },
        },
      }),
      goal: 'Slide t until the point t·a is as close to b as it can get.',
      done: (c, w) => Math.abs(w.t - c.lam) < 1e-9,
      solution: c => ({ t: c.lam }),
      feedback: {
        right: c => md`
The distance is smallest, ${fmt(c.rLen, 2)}, at $t = ${c.lam}$, the point $${vec(c.p)}$. On either side of it the distance grows.

At that same position the dot product of the segment with $a$ is exactly 0: the shortest connection is **orthogonal** to the line. You can therefore find the closest point by asking for a right angle, with no searching.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Projection onto a line',
      body: c => md`
The **orthogonal projection** of [[a:b]] onto the line through [[b:a]] is the point [[c:p]] of the line closest to $b$. What is left over, $b - p$, is the **residual**.

Since $p$ is on the line, $p = \lambda\,a$ for some number $\lambda$. The residual must be orthogonal to $a$:

$$(\qa{b} - \lambda\,\qb{a}) \cdot \qb{a} = 0$$

Solving for $\lambda$ gives

$$\lambda = \frac{\qb{a} \cdot \qa{b}}{\qb{a} \cdot \qb{a}}, \qquad \qc{p} = \lambda\,\qb{a}$$

For $a = ${vec(c.a)}$ and $b = ${vec(c.b)}$: $\lambda = ${c.ab}/${c.aa} = ${c.lam}$, so $p = ${vec(c.p)}$ and the residual is $${vec(c.r)}$, the dashed segment you made shortest. The number $\lambda$ is the slider position $t$ where that happened.`,
    },
    {
      kind: 'interact', phase: 'name', id: 'projection-zero',
      title: 'The same picture, drawn for you',
      body: c => md`
This figure computes the projection itself. The thick arrow along the line is $p$, the projection of $b$ onto the line through $a = ${vec(c.a)}$. The dotted segment is the residual $b - p$, and the small square marks its right angle with the line.

Drag $b$ to a **non-zero** vector whose projection onto the line is the zero vector.`,
      widget: c => ({ type: 'linmap', params: { mode: 'project', range: 5, snap: 0.5, line: c.a, vectors: [{ id: 'b', value: c.b, label: 'b', draggable: true }, { id: 'a', value: c.a, label: 'a', draggable: false }] } }),
      check: (c, w) => (!(w.projection.bNorm > 0) ? { ok: false, msg: 'That is the zero vector. Find a non-zero b.' }
        : w.projection.pNorm < 1e-9 ? true : { ok: false, msg: 'The projection p still has some length along the line.' }),
      solution: c => ({ b: c.bOrth }),
      hints: [md`$p = \lambda\,a$ is zero when $\lambda = 0$, that is, when $a \cdot b = 0$.`, c => md`Any $b$ orthogonal to $a = ${vec(c.a)}$ works, for example $${vec(c.bOrth)}$.`],
      feedback: {
        right: md`The projection vanishes exactly when $b$ is orthogonal to the line: then $a \cdot b = 0$, so $\lambda = 0$, and $b$ is all residual. At the other extreme, a $b$ that lies on the line is its own projection and has residual zero. In general the projection splits $b$ into a part along the line and a part orthogonal to it.`,
        wrong: md`Watch the thick arrow $p$ shrink as $b$ turns away from the line.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Projection onto a subspace',
      body: md`
Replace the line by a subspace $U$ with basis $b_1, \dots, b_k$, for example a plane through the origin. The projection $p$ of $b$ onto $U$ is again the closest point of $U$, and again the residual $b - p$ is orthogonal to $U$. It is enough that it is orthogonal to each basis vector.

Write $p = \lambda_1 b_1 + \dots + \lambda_k b_k = B\lambda$, where the matrix $B$ has the basis vectors as columns. The $k$ orthogonality conditions $b_i \cdot (b - B\lambda) = 0$, stacked, are

$$B^\top B\,\lambda = B^\top b$$

a system of $k$ equations for the $k$ coefficients ($B^\top$ is $B$ with rows and columns exchanged).

If the basis vectors are **orthogonal to each other**, the equations separate: each coefficient is $\lambda_i = \dfrac{b_i \cdot b}{b_i \cdot b_i}$, and $p$ is the sum of the projections onto each basis vector. For a basis that is not orthogonal, that sum is wrong.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Gram–Schmidt: making a basis orthogonal',
      body: md`
An orthogonal basis makes projection easy, and any basis can be turned into one. The **Gram–Schmidt method** builds the new vectors one at a time:

1. Keep the first: $u_1 = b_1$.
2. Remove from $b_2$ its projection onto $u_1$: $u_2 = b_2 - \dfrac{u_1 \cdot b_2}{u_1 \cdot u_1}\,u_1$.
3. Remove from $b_3$ its projections onto $u_1$ and onto $u_2$, and so on.

Each new vector is a residual, so it is orthogonal to everything built before it. Because each step only subtracts multiples of earlier vectors, $u_1, \dots, u_k$ span the same subspace as $b_1, \dots, b_k$.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
The plane $U$ in three dimensions has the basis $b_1 = ${vec(c.b1)}$, $b_2 = ${vec(c.b2)}$. These are not orthogonal: $b_1 \cdot b_2 = ${c.b1b2}$.

Project $b = ${vec(c.eb)}$ onto $U$.`,
      lines: [
        c => md`Gram–Schmidt: $u_1 = b_1 = ${vec(c.u1)}$. The coefficient is $\dfrac{u_1 \cdot b_2}{u_1 \cdot u_1} = \dfrac{${c.b2u1}}{${c.u1u1}} = ${c.gsCoef}$, so $u_2 = b_2 - ${c.gsCoef}\,u_1 = ${vec(c.u2)}$. Check: $u_1 \cdot u_2 = ${c.u1u2}$.`,
        c => md`Project $b$ onto $u_1$: $\dfrac{u_1 \cdot b}{u_1 \cdot u_1} = \dfrac{${c.ebu1}}{${c.u1u1}} = ${c.c1}$, giving $${c.c1}\,u_1 = ${vec(c.part1)}$.`,
        c => md`Project $b$ onto $u_2$: $\dfrac{u_2 \cdot b}{u_2 \cdot u_2} = \dfrac{${c.ebu2}}{${c.u2u2}} = ${c.c2}$, giving $${c.c2}\,u_2 = ${vec(c.part2)}$.`,
        c => md`Add the two parts: $p = ${vec(c.part1)} + ${vec(c.part2)} = ${vec(c.ep)}$.`,
        c => md`Check the residual $b - p = ${vec(c.er)}$: its dot product with $u_1$ is ${c.erU1} and with $u_2$ is ${c.erU2}. It is orthogonal to the plane, so $p$ is the closest point of $U$ to $b$.`,
      ],
      ask: md`Why was it correct to project onto $u_1$ and $u_2$ separately and add the results?`,
      options: c => [
        { text: 'Because u₁ and u₂ are orthogonal to each other, so the part of b along one has no component along the other', correct: true, why: md`With an orthogonal basis the conditions "residual orthogonal to $u_1$" and "residual orthogonal to $u_2$" do not interfere, and each coefficient comes from the line formula alone.` },
        { text: 'It works for any basis of the plane, so the Gram–Schmidt step was optional', misconception: 'projections-add-any-basis', why: md`Adding the separate projections onto the original $b_1$ and $b_2$ gives $${vec(c.naive)}$, not $${vec(c.ep)}$. The part of $b$ that $b_1$ and $b_2$ share is counted twice.` },
        { text: 'Because u₁ and u₂ both have length 1', why: md`They do not: $u_1 \cdot u_1 = ${c.u1u1}$ and $u_2 \cdot u_2 = ${c.u2u2}$. The division by $u_i \cdot u_i$ in the formula takes care of length. What matters is the right angle between them.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'project-onto-line-steps', support: true,
      title: 'Projection, step by step',
      body: c => md`
The projection of $b$ onto the line through $a$ is $p = \lambda\,a$ with $\lambda = \dfrac{a \cdot b}{a \cdot a}$.

Fill in the pieces for $a = ${vec(c.sa)}$ and $b = ${vec(c.sb)}$.`,
      rows: ['$a \\cdot b$', '$a \\cdot a$', '$\\lambda$', 'first entry of $p$', 'second entry of $p$'],
      cols: ['value'],
      cells: c => [[{ value: c.sab, tol: 0.01 }], [{ value: c.saa, tol: 0.01 }], [{ value: c.sLam, tol: 0.01 }], [{ value: c.sP[0], tol: 0.01 }], [{ value: c.sP[1], tol: 0.01 }]],
      hints: [c => md`$a \cdot b = ${terms(c.sa, c.sb)}$ and $a \cdot a = ${terms(c.sa, c.sa)}$.`],
      feedback: {
        right: c => md`$\lambda = ${c.sab}/${c.saa} = ${c.sLam}$ and $p = ${c.sLam}\,a = ${vec(c.sP)}$. The residual $b - p = ${vec(c.sR)}$ has dot product ${c.sRa} with $a$, as it must.`,
        wrong: c => md`$a \cdot b = ${c.sab}$, $a \cdot a = ${c.saa}$. Divide to get $\lambda$, then multiply $a$ (not $b$) by $\lambda$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'gram-schmidt-second-vector',
      title: 'One Gram–Schmidt step',
      body: c => md`
A basis of the plane is $b_1 = ${vec(c.g1)}$, $b_2 = ${vec(c.g2)}$. Gram–Schmidt keeps $u_1 = b_1$ and replaces $b_2$ by

$$u_2 = b_2 - \frac{u_1 \cdot b_2}{u_1 \cdot u_1}\,u_1$$

Compute $u_2$.`,
      rows: ['$u_2$'],
      cols: ['first entry', 'second entry'],
      cells: c => [[{ value: c.gU2[0], tol: 0.01 }, { value: c.gU2[1], tol: 0.01 }]],
      hints: [c => md`$u_1 \cdot b_2 = ${c.g21}$ and $u_1 \cdot u_1 = ${c.g11}$.`, c => md`The coefficient is ${c.gCoef}, so subtract ${c.gCoef} times $${vec(c.g1)}$ from $${vec(c.g2)}$.`],
      feedback: {
        right: c => md`The coefficient is $${c.g21}/${c.g11} = ${c.gCoef}$, so $u_2 = ${vec(c.g2)} - ${vec(c.g1)} = ${vec(c.gU2)}$. Check: $u_1 \cdot u_2 = ${c.gCheck}$. The pair $u_1, u_2$ is an orthogonal basis of the same plane.`,
        wrong: c => md`$u_1 \cdot b_2 = ${c.g21}$ and $u_1 \cdot u_1 = ${c.g11}$, so the coefficient is ${c.gCoef}. Subtract that multiple of $u_1$ from $b_2$, entry by entry.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'projection-nonorthogonal-basis',
      title: 'A basis that is not orthogonal',
      body: c => md`
Project $b = ${vec(c.nb)}$ onto the plane spanned by $b_1 = ${vec(c.n_b1)}$ and $b_2 = ${vec(c.n_b2)}$. These two are not orthogonal, so the coefficients of $p = \lambda_1 b_1 + \lambda_2 b_2$ must be found together.

Find $\lambda_1$ and $\lambda_2$.`,
      rows: ['value'],
      cols: ['$\\lambda_1$', '$\\lambda_2$'],
      cells: c => [[{ value: c.nLam[0], tol: 0.01 }, { value: c.nLam[1], tol: 0.01 }]],
      hints: [
        md`The residual $b - \lambda_1 b_1 - \lambda_2 b_2$ must have dot product zero with $b_1$ and with $b_2$. That gives two equations.`,
        c => md`They are $${c.G[0][0]}\lambda_1 + ${c.G[0][1]}\lambda_2 = ${c.rhs[0]}$ and $${c.G[1][0]}\lambda_1 + ${c.G[1][1]}\lambda_2 = ${c.rhs[1]}$.`,
      ],
      feedback: {
        right: c => md`The conditions $B^\top B\,\lambda = B^\top b$ read $${c.G[0][0]}\lambda_1 + ${c.G[0][1]}\lambda_2 = ${c.rhs[0]}$ and $${c.G[1][0]}\lambda_1 + ${c.G[1][1]}\lambda_2 = ${c.rhs[1]}$, with solution $\lambda = ${vec(c.nLam)}$. So $p = ${vec(c.nP)}$ and the residual $${vec(c.nR)}$ is orthogonal to both basis vectors.`,
        wrong: c => md`Taking the dot product of $b - \lambda_1 b_1 - \lambda_2 b_2$ with $b_1$ and with $b_2$ gives $${c.G[0][0]}\lambda_1 + ${c.G[0][1]}\lambda_2 = ${c.rhs[0]}$ and $${c.G[1][0]}\lambda_1 + ${c.G[1][1]}\lambda_2 = ${c.rhs[1]}$. Using the line formula on each basis vector separately is not valid here, because $b_1 \cdot b_2 \neq 0$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'project-twice',
      title: 'Project again',
      body: c => md`
The projection of $b = ${vec(c.b)}$ onto the line through $a = ${vec(c.a)}$ is $p = ${vec(c.p)}$.

Now project $p$ itself onto the same line. What do you get?`,
      options: c => [
        { text: `${vec(c.p)} again`, correct: true, why: md`$p$ already lies on the line, so the closest point of the line to $p$ is $p$ itself, with residual zero. Projecting a second time changes nothing.` },
        { text: 'A shorter vector on the same line', misconception: 'projection-twice-shrinks', why: md`The first projection made $b$ shorter (from ${c.bLen} to ${fmt(c.pLen, 2)}) by removing its part orthogonal to the line. $p$ has no such part left to remove.` },
        { text: 'The zero vector', why: md`That would happen if $p$ were orthogonal to the line. It lies on the line instead.` },
        { text: `${vec(c.b)}: the second projection undoes the first`, misconception: 'projection-is-rotation', why: md`A projection cannot be undone: every vector $p + k\,${vec(c.r)}$ has the same projection $p$, so the residual that was discarded is lost.` },
      ],
      hints: [md`Which point of the line is closest to a point that is already on the line?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'best-multiple-of-template',
      title: 'Matching a template',
      body: c => md`
A detector knows the shape of the signal it is looking for: the template $a = ${vec(c.tmpl)}$, three readings in a row. The signal arrives at an unknown strength, so a clean recording would be a multiple $k\,a$.

One recording is $b = ${vec(c.meas)}$, which is not an exact multiple of the template.

Which strength $k$ makes $k\,a$ closest to $b$ in Euclidean distance?`,
      answer: c => ({ value: c.tLam, tol: 0.01 }),
      hints: [md`The closest multiple of $a$ to $b$ is the projection of $b$ onto the line through $a$.`, c => md`$k = \dfrac{a \cdot b}{a \cdot a}$ with $a \cdot b = ${c.tDot}$ and $a \cdot a = ${c.tSq}$.`],
      feedback: {
        right: c => md`
$k = ${c.tDot}/${c.tSq} = ${c.tLam}$, so the best match is $${vec(c.tP)}$. The residual $${vec(c.tR)}$, of length ${fmt(c.tRLen, 2)}, is the part of the recording that no multiple of the template can explain. It is orthogonal to the template.

"Find the member of a restricted family that is closest to the data" is a projection whenever the family is a line or a subspace. Fitting models to data will reuse exactly this picture.`,
        wrong: c => md`All multiples of $a$ form a line. The closest point of that line to $b$ is $\lambda\,a$ with $\lambda = \dfrac{a \cdot b}{a \cdot a} = \dfrac{${c.tDot}}{${c.tSq}}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-projections',
      title: 'From memory',
      body: md`Without looking back: what is the orthogonal projection of a vector onto a line or subspace, what property identifies it, how do you compute it for a line, and what does Gram–Schmidt do?`,
      model: md`
The orthogonal projection of $b$ onto a line or subspace is the point of it closest to $b$. It is identified by its residual $b - p$ being orthogonal to the line or subspace. For the line through $a$: $p = \lambda a$ with $\lambda = \frac{a \cdot b}{a \cdot a}$.

For a subspace with basis vectors as the columns of $B$, the coefficients solve $B^\top B\lambda = B^\top b$. If the basis is orthogonal, the projection is the sum of the projections onto each basis vector. Gram–Schmidt makes a basis orthogonal by subtracting from each vector its projections onto the vectors already built.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The **orthogonal projection** $p$ of $b$ onto a line or subspace is its closest point to $b$. The **residual** $b - p$ is orthogonal to what you projected onto.
- Onto the line through $a$: $p = \dfrac{a \cdot b}{a \cdot a}\,a$.
- Onto a subspace with basis in the columns of $B$: $p = B\lambda$ with $B^\top B\,\lambda = B^\top b$. With an orthogonal basis, add the projections onto each basis vector.
- **Gram–Schmidt** turns any basis into an orthogonal basis of the same subspace by subtracting projections.
- A projection never lengthens a vector, cannot be undone, and changes nothing when applied a second time.

Next: orthogonal bases whose vectors also have length 1, and the matrices built from them.`,
    },
  ],
};
