import { md, fmt } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.join(', ')})`;
const par = x => (x < 0 ? `(${fmt(x, 1)})` : fmt(x, 1));
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const fromCols = cols => cols[0].map((_, i) => cols.map(v => v[i]));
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
  id: 'mm04-span-independence',
  title: 'Span and linear independence',
  track: 'maths',
  minutes: 14,
  question: 'Given a few vectors, what can you build from them, and how do you tell when one of them adds nothing new?',
  summary: 'Describe the span of a set of vectors, and test whether the vectors are linearly independent by looking for a combination that gives zero.',
  prereqs: ['mm02-matrices', 'mm03-elimination'],
  sources: [{ book: 'mml', chapter: 2, section: '2.4' }, { book: 'mml', chapter: 2, section: '2.5' }],
  misconceptions: {
    'span-positive-only': 'Allowing only positive coefficients in a linear combination, so the span looks like a wedge',
    'three-vectors-fill-space': 'Assuming that n vectors always span an n-dimensional space',
  },

  setup({ E }) {
    const L = E.linalg;
    // The two step vectors of the figure and a target that needs a negative coefficient.
    const u = [2, 1], v = [1, -1];
    const start = { a: 1, b: 1 };
    const target = [0, 3];
    const coefT = L.solve(fromCols([u, v]), target).map(tidy);
    const collapsed = [[u[0], -u[0]], [u[1], -u[1]]];

    // Worked example: three vectors in space.
    const ex = [[1, 2, 1], [0, 1, 1], [1, 4, 3]];
    const exM = fromCols(ex);
    const exR = L.rref(exM);
    const exNull = L.nullSpace(exM);
    const exZero = comb(exNull[0], ex);
    const exRebuilt = comb([-exNull[0][0], -exNull[0][1]], [ex[0], ex[1]]);

    // Supported practice: coefficients of a combination.
    const pu = [1, 2], pv = [3, 1], pw = [5, 5];
    const pc = L.solve(fromCols([pu, pv]), pw).map(tidy);

    // A combination of three plane vectors that gives zero.
    const zp = [1, 1], zq = [1, -1], zr = [4, 2];
    const zc = L.solve(fromCols([zp, zq]), zr.map(x => -x)).map(tidy);
    const zCheck = comb([...zc, 1], [zp, zq, zr]);
    const zDot = L.dot(zp, zr);

    // Span of a dependent pair is a line.
    const lu = [1, 2], lv = [2, 4], lx = 3;
    const lt = (lx / lu[0]) * lu[1];
    const lRank = L.rank(fromCols([lu, lv]));

    // The independent pair of the choice step is not perpendicular.
    const ind = [[1, 0], [1, 1]];
    const indRank = L.rank(fromCols(ind)), indDot = L.dot(ind[0], ind[1]);
    const three = [[1, 0], [0, 1], [1, 1]];
    const threeRank = L.rank(fromCols(three));

    // Transfer: predictions of a linear model live in the span of the feature columns.
    const c1 = [1, 0, 1], c2 = [0, 1, 1], y12 = [2, 3];
    const wFit = y12.slice();
    const y3 = comb(wFit, [c1, c2])[2];
    const rankHit = L.rank(fromCols([c1, c2, [...y12, y3]])), rankMiss = L.rank(fromCols([c1, c2, [...y12, y3 - 1]]));

    return {
      u, v, start, target, coefT, collapsed, startTip: comb([start.a, start.b], [u, v]),
      ex, exM, exR, exNull, exZero, exRebuilt, pu, pv, pw, pc, zp, zq, zr, zc, zCheck, zDot,
      lu, lv, lx, lt, lRank, ind, indRank, indDot, three, threeRank, c1, c2, y12, wFit, y3, rankHit, rankMiss,
    };
  },

  claims: [
    c => c.coefT[0] === 1 && c.coefT[1] === -2,
    c => c.startTip[0] === 3 && c.startTip[1] === 0,
    c => c.collapsed[0][0] * c.collapsed[1][1] - c.collapsed[0][1] * c.collapsed[1][0] === 0,
    c => JSON.stringify(c.exR.R) === '[[1,0,1],[0,1,2],[0,0,0]]' && JSON.stringify(c.exR.pivots) === '[0,1]',
    c => JSON.stringify(c.exNull) === '[[-1,-2,1]]' && c.exZero.every(x => x === 0),
    c => JSON.stringify(c.exRebuilt) === JSON.stringify(c.ex[2]),
    c => c.pc[0] === 2 && c.pc[1] === 1,
    c => c.zc[0] === -3 && c.zc[1] === -1 && c.zCheck.every(x => x === 0) && c.zDot !== 0,
    c => c.lt === 6 && c.lRank === 1,
    c => c.indRank === 2 && c.indDot !== 0 && c.threeRank === 2,
    c => c.y3 === 5 && c.rankHit === 2 && c.rankMiss === 3,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two kinds of step',
      body: c => md`
You stand at the origin of the plane and may move in only two ways: along $u = ${vec(c.u)}$ or along $v = ${vec(c.v)}$.

You may take any amount of each: two and a half steps of $u$, or a step of $v$ backwards. Taking $a$ steps of $u$ and $b$ steps of $v$ brings you to the point

$$a\,u + b\,v$$

With $a = ${c.start.a}$ and $b = ${c.start.b}$, for example, you arrive at $${vec(c.startTip)}$.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Where can you get to?',
      body: c => md`
Using only steps along $u = ${vec(c.u)}$ and $v = ${vec(c.v)}$, in any amounts, forwards or backwards: which points of the plane can you reach?`,
      options: [
        { text: 'Every point of the plane', correct: true, why: md`Two directions that do not lie on one line are enough to reach anywhere, as long as backward and fractional steps are allowed.` },
        { text: 'Only the points in the wedge between u and v', why: md`That would be true with forward steps only. Negative amounts open up the rest of the plane.` },
        { text: 'Only points on the line through u and on the line through v', why: md`Those are the points you reach using one kind of step alone. Mixing the two gets you off both lines.` },
      ],
      reveal: md`Next you will try to reach a point that lies outside the wedge between $u$ and $v$.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Reach the target',
      body: c => md`
The solid path goes $a$ steps along $u$; the dashed path then goes $b$ steps along $v$. The thin arrows from the origin are $u$ and $v$ themselves.

The target $${vec(c.target)}$ is not between $u$ and $v$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 340, yTicks: [-4, -2, 0, 2, 4],
          controls: [
            { id: 'a', label: 'a (steps of u)', min: -3, max: 3, step: 0.5, value: c.start.a },
            { id: 'b', label: 'b (steps of v)', min: -3, max: 3, step: 0.5, value: c.start.b },
          ],
          view: s => {
            const mid = [s.a * c.u[0], s.a * c.u[1]], tip = [mid[0] + s.b * c.v[0], mid[1] + s.b * c.v[1]];
            const hit = Math.abs(tip[0] - c.target[0]) < 1e-9 && Math.abs(tip[1] - c.target[1]) < 1e-9;
            return {
              x: [-7, 7], y: [-4, 4], xLabel: '', yLabel: '',
              segments: [
                { x1: -7, y1: 0, x2: 7, y2: 0, width: 1 }, { x1: 0, y1: -4, x2: 0, y2: 4, width: 1 },
                ...arrow([0, 0], c.u, { color: 0, width: 1.5, opacity: 0.7 }), ...arrow([0, 0], c.v, { color: 1, width: 1.5, opacity: 0.7 }),
                ...arrow([0, 0], mid, { color: 0, width: 3 }), ...arrow(mid, tip, { color: 1, width: 3, dash: '6 4' }),
              ],
              points: [{ x: c.target[0], y: c.target[1], color: 2, r: 8, opacity: 0.9 }, { x: tip[0], y: tip[1], color: 3, r: 4 }],
              texts: [
                { x: c.u[0], y: c.u[1], text: 'u', dx: 6, dy: -6 }, { x: c.v[0], y: c.v[1], text: 'v', dx: 6, dy: 14 },
                { x: c.target[0], y: c.target[1], text: 'target', dx: 12, dy: -8 },
              ],
              readout: `$a\\,u + b\\,v$ = ${par(s.a)} × ${vec(c.u)} + ${par(s.b)} × ${vec(c.v)} = **(${fmt(tip[0], 1)}, ${fmt(tip[1], 1)})**${hit ? ': on the target' : ''}`,
              out: { tx: tip[0], ty: tip[1], hit },
            };
          },
        },
      }),
      goal: c => `Choose a and b so that the path ends on the target ${vec(c.target)}.`,
      done: (c, w) => w.hit === true,
      solution: c => ({ a: c.coefT[0], b: c.coefT[1] }),
      feedback: {
        right: c => md`$${c.coefT[0]}\,u + (${c.coefT[1]})\,v = ${vec(c.target)}$. A negative amount of $v$ was needed: you walk along $v$ backwards. Finding the amounts is solving a linear system, $2a + b = ${c.target[0]}$ and $a - b = ${c.target[1]}$, and for this $u$ and $v$ that system has a solution for every target.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Break it',
      body: c => md`
The same two arrows, now as the columns of a matrix (marked î and ĵ, as before). The slanted grid shows every point reachable with whole-number amounts $a$ and $b$; in between lie the fractional amounts. At the start the grid covers the plane.

Drag the tips of the two arrows.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: fromCols([c.u, c.v]), matrixName: 'A', editable: true, animate: false, showDet: false, range: 4, snap: 0.5,
          readout: (s, info) => {
            const [p, q] = info.columns, flat = Math.abs(info.det) < 1e-9;
            return `Arrows ${vec(p)} and ${vec(q)}: ${flat ? 'their combinations **all lie on one line**' : 'their combinations fill the plane'}`;
          },
          out: (s, info) => ({ flat: Math.abs(info.det) < 1e-9, nonzero: info.columns.every(q => Math.hypot(q[0], q[1]) > 1e-9) }),
        },
      }),
      goal: 'Move one arrow so that the combinations of the two no longer fill the plane. Keep both arrows non-zero.',
      done: (c, w) => w.flat && w.nonzero,
      solution: c => ({ matrix: c.collapsed }),
      feedback: {
        right: md`
The grid has collapsed onto a single line. That happens exactly when the two arrows lie on one line through the origin, so that one is a multiple of the other. Stepping along the second arrow then never leaves the line of the first: it adds nothing new.

Any tilt away from that line, however small, and the combinations fill the plane again. No right angle is needed.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Linear combination and span',
      body: c => md`
A **linear combination** of vectors is a sum of multiples of them:

$$\qa{a\,u} + \qb{b\,v}$$

In the first figure, [[a:the solid path]] is $\qa{a\,u}$ and [[b:the dashed path]] is $\qb{b\,v}$. The numbers $a$ and $b$ are the coefficients; they may be negative or zero.

The **span** of a set of vectors is the set of **all** their linear combinations: every point you can reach.

- The span of one non-zero vector is a line through the origin.
- The span of $${vec(c.u)}$ and $${vec(c.v)}$ is the whole plane.

The same definition works for any number of vectors with any number of entries. In matrix terms, the span of the columns of $A$ is the set of all outputs $A\,x$, so $A\,x = b$ has a solution exactly when $b$ is in the span of the columns.

A span always contains the zero vector, and sums and multiples of its members stay inside it. A set of vectors with these properties is called a **subspace**.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Linear independence',
      body: md`
Vectors are **linearly dependent** if one of them is a linear combination of the others: it lies in their span and adds nothing to it. If no vector is redundant in this way, they are **linearly independent**.

The standard test puts all the vectors on an equal footing. Look for coefficients, **not all zero**, with

$$c_1 v_1 + c_2 v_2 + \dots + c_k v_k = 0$$

If such coefficients exist, the vectors are dependent (move any term with a non-zero coefficient to the other side and divide). If the only solution is $c_1 = \dots = c_k = 0$, they are independent.

For two vectors, dependent means lying on one line through the origin, as in the collapsed grid. Independence does not require a right angle: any two directions that differ will do.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Are $v_1 = ${vec(c.ex[0])}$, $v_2 = ${vec(c.ex[1])}$ and $v_3 = ${vec(c.ex[2])}$ linearly independent?`,
      lines: [
        c => md`The test equation $c_1 v_1 + c_2 v_2 + c_3 v_3 = 0$ is a linear system for the coefficients. Its matrix has the vectors as columns, and every right side is zero: $${mat(c.exM)}$.`,
        c => md`Elimination gives the reduced row echelon form $${mat(c.exR.R)}$. The zero right sides stay zero, so they are left out.`,
        md`Columns 1 and 2 hold pivots. Column 3 does not, so $c_3$ is a free variable and there are solutions other than all zeros: the vectors are **dependent**.`,
        c => md`Take $c_3 = 1$. The rows give $c_1 = ${c.exNull[0][0]}$ and $c_2 = ${c.exNull[0][1]}$, so $-v_1 - 2v_2 + v_3 = 0$, which is $v_3 = v_1 + 2v_2$.`,
        c => md`Check: $${vec(c.ex[0])} + 2 \cdot ${vec(c.ex[1])} = ${vec(c.exRebuilt)}$.`,
      ],
      ask: md`Why does a column without a pivot settle the question?`,
      options: [
        { text: 'Its coefficient is a free variable, so it can be set to a non-zero value and the test equation still holds: a combination that gives zero without all coefficients being zero', correct: true, why: md`That is the definition of dependence. A pivot in every column would leave only the all-zero solution, and the vectors would be independent.` },
        { text: 'The row of zeros in the echelon form shows that one of the vectors is the zero vector', misconception: 'slip', why: md`None of the three vectors is zero. The zero row says that one of the three equations repeated what the others said, which leaves a coefficient free.` },
        { text: 'A missing pivot means the vectors are not at right angles to each other', misconception: 'independent-is-orthogonal', why: md`Angles play no part in the test. $v_1$ and $v_2$ are independent of each other and are not at a right angle either.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'coefficients-of-combination', support: true,
      title: 'Find the coefficients',
      body: c => md`
Write $w = ${vec(c.pw)}$ as a linear combination $a\,u + b\,v$ of $u = ${vec(c.pu)}$ and $v = ${vec(c.pv)}$.

Entry by entry, $a\,u + b\,v = w$ is the system $a + 3b = ${c.pw[0]}$ and $2a + b = ${c.pw[1]}$.`,
      rows: ['coefficient'],
      cols: ['$a$', '$b$'],
      cells: c => [[{ value: c.pc[0] }, { value: c.pc[1] }]],
      hints: [md`Subtract twice the first equation from the second to remove $a$.`],
      feedback: {
        right: c => md`$${c.pc[0]} \cdot ${vec(c.pu)} + ${c.pc[1]} \cdot ${vec(c.pv)} = ${vec(c.pw)}$. Because $u$ and $v$ are independent, these coefficients are the only ones that work.`,
        wrong: c => md`Solve $a + 3b = ${c.pw[0]}$ and $2a + b = ${c.pw[1]}$, then check by computing $a\,u + b\,v$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-set-independent',
      body: md`Which of these sets of vectors is linearly independent?`,
      options: c => [
        { text: `${vec(c.ind[0])} and ${vec(c.ind[1])}`, correct: true, why: md`Neither is a multiple of the other, so the only combination giving zero is the all-zero one. They are not perpendicular, and they do not need to be.` },
        { text: `${vec(c.lu)} and ${vec(c.lv)}`, why: md`The second is twice the first: $2 \cdot ${vec(c.lu)} - ${vec(c.lv)} = 0$. They lie on one line.` },
        { text: `${c.three.map(vec).join(', ')}: it contains a perpendicular pair`, misconception: 'independent-is-orthogonal', why: md`The first two are independent, but the third is their sum, so the set of three is dependent. A perpendicular pair inside a set does not make the whole set independent, and in the plane any three vectors are dependent.` },
        { text: '(2, 0) and (0, 0)', why: md`Any set containing the zero vector is dependent: $0 \cdot (2, 0) + 1 \cdot (0, 0) = 0$ with a non-zero coefficient.` },
      ],
      hints: [md`For each set, ask whether some vector is a combination of the others.`],
    },
    {
      kind: 'table', phase: 'practice', id: 'combination-giving-zero',
      title: 'Three arrows in the plane',
      body: c => md`
No two of the vectors $p = ${vec(c.zp)}$, $q = ${vec(c.zq)}$ and $r = ${vec(c.zr)}$ lie on one line. They are still linearly dependent. Show it: find $x$ and $y$ with

$$x\,p + y\,q + 1 \cdot r = 0$$`,
      rows: ['coefficient'],
      cols: ['$x$', '$y$'],
      cells: c => [[{ value: c.zc[0] }, { value: c.zc[1] }]],
      hints: [c => md`Entry by entry: $x + y + ${c.zr[0]} = 0$ and $x - y + ${c.zr[1]} = 0$.`, md`Add the two equations to remove $y$.`],
      feedback: {
        right: c => md`$${c.zc[0]}\,p + (${c.zc[1]})\,q + r = 0$, a combination that gives zero with non-zero coefficients. So $r = ${-c.zc[0]}p + ${-c.zc[1]}q$: it was already in the span of $p$ and $q$. Two independent vectors span the plane, so a third plane vector is always redundant.`,
        wrong: c => md`Solve $x + y = ${-c.zr[0]}$ and $x - y = ${-c.zr[1]}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'span-of-dependent-pair',
      body: c => md`The point $(${c.lx}, t)$ lies in the span of $${vec(c.lu)}$ and $${vec(c.lv)}$ for exactly one value of $t$. Which?`,
      answer: c => ({ value: c.lt, tol: 1e-6 }),
      hints: [md`Are the two vectors independent? What does their span look like?`, c => md`Both lie on the line through the origin and $${vec(c.lu)}$, where the second entry is twice the first.`],
      feedback: {
        right: c => md`$${vec(c.lv)}$ is twice $${vec(c.lu)}$, so the pair is dependent and its span is only a line: all multiples of $${vec(c.lu)}$. The point with first entry ${c.lx} on that line is $(${c.lx}, ${c.lt})$.`,
        wrong: c => md`The two vectors are multiples of each other, so every combination of them is a multiple of $${vec(c.lu)}$. Which multiple has first entry ${c.lx}?`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'target-in-column-span',
      title: 'What a linear model can produce',
      body: c => md`
A linear model has two features, measured in three cases. As columns over the cases they are $f_1 = ${vec(c.c1)}$ and $f_2 = ${vec(c.c2)}$. Its three predictions are $w_1 f_1 + w_2 f_2$ for weights $w_1$, $w_2$ of your choice.

The observed values in the three cases are $(${c.y12[0]}, ${c.y12[1]}, y_3)$. For which $y_3$ can the model reproduce all three observations exactly?`,
      answer: c => ({ value: c.y3, tol: 1e-6 }),
      hints: [md`The predictions are a linear combination of the two columns. Which weights match the first two observations?`, c => md`The first entries force $w_1 = ${c.wFit[0]}$ and the second entries force $w_2 = ${c.wFit[1]}$. What does that make the third prediction?`],
      feedback: {
        right: c => md`The first two cases force $w_1 = ${c.wFit[0]}$ and $w_2 = ${c.wFit[1]}$, and then the third prediction is $${c.wFit[0]} + ${c.wFit[1]} = ${c.y3}$. Whatever the weights, the vector of predictions lies in the span of the feature columns, here a plane inside three-dimensional space. Observations off that plane cannot be fitted exactly, only approximated.`,
        wrong: c => md`Entry by entry: $w_1 = ${c.y12[0]}$, $w_2 = ${c.y12[1]}$, and the third prediction is $w_1 + w_2$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-span-independence',
      title: 'From memory',
      body: md`Without looking back: what is the span of a set of vectors, what does it mean for vectors to be linearly independent, and how do you test it?`,
      model: md`
The span of a set of vectors is the set of all their linear combinations (sums of multiples, with any coefficients, negative ones included).

Vectors are linearly dependent if one of them is a combination of the others, which is the same as a combination with coefficients not all zero giving the zero vector. They are independent if only the all-zero combination gives zero. To test, put the vectors as columns of a matrix and eliminate: a pivot in every column means independent, a column without a pivot means dependent. Independence has nothing to do with right angles.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **linear combination** is a sum of multiples. The **span** of a set of vectors is everything their combinations can reach.
- $A\,x = b$ has a solution exactly when $b$ is in the span of the columns of $A$.
- Vectors are **linearly dependent** if some combination with coefficients not all zero gives the zero vector; one of them is then redundant. Otherwise they are **independent**.
- Test by elimination: vectors as columns, a pivot in every column means independent.
- Independent does **not** mean perpendicular.

Next: the smallest sets that still span a space, and how many vectors they contain.`,
    },
  ],
};
