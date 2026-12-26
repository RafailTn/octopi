import { md, fmt } from '../../../app/runtime/md.js';

const vec = v => `(${v.join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const par = x => (x < 0 ? `(${x})` : `${x}`);
const terms = (a, b) => a.map((x, i) => `${par(x)} \\cdot ${par(b[i])}`).join(' + ');

export default {
  id: 'mm08-angles-orthogonality',
  title: 'Angles and orthogonality',
  track: 'maths',
  minutes: 13,
  question: 'The dot product of two vectors is a single number. What does it say about the directions of the two vectors?',
  summary: 'Compute the angle between two vectors from their dot product and lengths, recognise orthogonal vectors by a dot product of zero, and use the Cauchy–Schwarz inequality as the reason the cosine stays between −1 and 1.',
  prereqs: ['mm07-norms-inner-products'],
  sources: [
    { book: 'mml', chapter: 3, section: '3.4' },
    { book: 'mml', chapter: 3, section: '3.5' },
  ],
  misconceptions: {
    'dot-product-is-similarity': 'Reading a large dot product as similar direction, without dividing by the lengths',
    'orthogonal-means-zero-vector': 'Thinking a dot product of zero requires one of the vectors to be zero',
  },

  setup({ E }) {
    const L = E.linalg;
    const deg = r => (r * 180) / Math.PI;
    const cos = (a, b) => L.dot(a, b) / (L.norm(a) * L.norm(b));

    // Hook: fixed lengths, free direction.
    const hu = [3, 0], hvLen = 2;
    const hookMax = L.norm(hu) * hvLen;
    const hv1 = [2, 0], hv2 = [0, 2], hv3 = [-2, 0];

    // Explore.
    const u0 = [2, 1], v0 = [1, 2], vOrth = [-1, 2];

    // Worked example in three dimensions.
    const eu = [1, 2, 2], ev = [4, 0, 3];
    const eDot = L.dot(eu, ev), eNu = L.norm(eu), eNv = L.norm(ev);
    const eCos = eDot / (eNu * eNv), eDeg = deg(L.angle(eu, ev));
    const eu2 = L.scale(eu, 2);

    // Supported practice.
    const su = [4, 3], sv = [4, -3];
    const sDot = L.dot(su, sv), sNu = L.norm(su), sNv = L.norm(sv), sCos = cos(su, sv);

    // Solve for an entry that makes two vectors orthogonal: (t, 4) and (2, -3).
    const tFixed = [2, -3], tOther = 4;
    const tAns = -(tFixed[1] * tOther) / tFixed[0];

    // Equality in Cauchy-Schwarz.
    const cu = [3, 4], cv0 = [-2, 1], cvSol = [-3, -4];

    // Independent but not orthogonal.
    const iu = [1, 0], iv = [1, 1];

    // Orthogonality depends on the inner product.
    const A = [[2, 1], [1, 1]];
    const ox = [2, 1], oy = [1, -2];
    const oDot = L.dot(ox, oy), Aoy = L.matvec(A, oy), oIp = L.dot(ox, Aoy);

    // Transfer: word counts.
    const dA = [2, 1, 2, 0], dB = [4, 2, 4, 0], dC = [0, 2, 1, 2];

    return {
      hu, hvLen, hookMax, hv1, hv2, hv3, hd1: L.dot(hu, hv1), hd2: L.dot(hu, hv2), hd3: L.dot(hu, hv3),
      u0, v0, vOrth, d0: L.dot(u0, v0), dOrth: L.dot(u0, vOrth),
      eu, ev, eDot, eNu, eNv, eCos, eDeg, eu2, eDot2: L.dot(eu2, ev), eCos2: cos(eu2, ev),
      su, sv, sDot, sNu, sNv, sCos,
      tFixed, tOther, tAns, tCheck: L.dot([tAns, tOther], tFixed),
      cu, cv0, cvSol, cBound: L.norm(cu) * L.norm(cvSol), cDot: L.dot(cu, cvSol),
      iu, iv, iDot: L.dot(iu, iv), iRank: L.rank([[iu[0], iv[0]], [iu[1], iv[1]]]),
      A, ox, oy, oDot, Aoy, oIp, posDefA: L.isPosDef(A),
      dA, dB, dC, cosAB: cos(dA, dB), cosAC: cos(dA, dC), distAB: L.norm(L.sub(dA, dB)), distAC: L.norm(L.sub(dA, dC)),
      nA: L.norm(dA), nB: L.norm(dB), nC: L.norm(dC), dotAB: L.dot(dA, dB), dotAC: L.dot(dA, dC),
    };
  },

  claims: [
    c => c.hookMax === 6 && c.hd1 === 6 && c.hd2 === 0 && c.hd3 === -6,
    c => c.d0 === 4 && c.dOrth === 0,
    c => c.eDot === 10 && c.eNu === 3 && c.eNv === 5 && Math.abs(c.eCos - 2 / 3) < 1e-12 && Math.abs(c.eDeg - 48.19) < 0.01,
    c => c.eDot2 === 20 && Math.abs(c.eCos2 - c.eCos) < 1e-12,
    c => Math.abs(c.eDot) <= c.eNu * c.eNv,
    c => c.sDot === 7 && c.sNu === 5 && c.sNv === 5 && Math.abs(c.sCos - 0.28) < 1e-12,
    c => c.tAns === 6 && c.tCheck === 0,
    c => c.cBound === 25 && c.cDot === -25,
    c => c.iDot === 1 && c.iRank === 2,
    c => c.oDot === 0 && c.oIp === -1 && c.posDefA === true,
    c => Math.abs(c.cosAB - 1) < 1e-12 && Math.abs(c.cosAC - 4 / 9) < 1e-12 && c.distAB === 3 && Math.abs(c.distAC - Math.sqrt(10)) < 1e-12,
    c => c.nA === 3 && c.nB === 6 && c.nC === 3 && c.dotAB === 18 && c.dotAC === 4,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One number from two arrows',
      body: c => md`
Take $u = ${vec(c.hu)}$, an arrow of length ${c.hu[0]}, and a second arrow $v$ of length ${c.hvLen} that you may point anywhere.

- Pointing the same way as $u$, $v = ${vec(c.hv1)}$, the dot product is $u \cdot v = ${c.hd1}$.
- Pointing straight up, $v = ${vec(c.hv2)}$, it is ${c.hd2}.
- Pointing the opposite way, $v = ${vec(c.hv3)}$, it is ${c.hd3}.

The lengths never changed. Only the direction of $v$ did.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How large can it get?',
      body: c => md`
An arrow $u$ has length ${c.hu[0]} and an arrow $v$ has length ${c.hvLen}. You may turn $v$ to any direction.

What is the largest value the dot product $u \cdot v$ can take?`,
      options: c => [
        { text: `${c.hookMax}, the product of the two lengths, reached when they point the same way`, correct: true, why: md`The dot product is largest when the arrows are aligned, and then it equals length times length. It can never exceed that.` },
        { text: `${c.hookMax}, reached when the arrows are at a right angle`, why: md`At a right angle the dot product is 0: for $${vec(c.hu)}$ and $${vec(c.hv2)}$ every product of matching entries vanishes.` },
        { text: 'There is no largest value: some direction always gives more', why: md`With the lengths fixed, the dot product is trapped between $-${c.hookMax}$ and $${c.hookMax}$. That limit is the main fact of this lesson.` },
      ],
      reveal: md`So the dot product, compared with the product of the lengths, measures how well two arrows are aligned. Next you will look for the direction where it vanishes.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Where the dot product vanishes',
      body: md`
The figure shows two arrows and the angle between them. The readout compares the dot product $u \cdot v$ with the product of the two lengths, and gives their ratio.

Drag the tip of $v$ and watch the ratio as the angle opens and closes.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'vectors', range: 4, snap: 0.5, showAngle: true,
          vectors: [{ id: 'u', value: c.u0, label: 'u', draggable: true }, { id: 'v', value: c.v0, label: 'v', draggable: true }],
          readout: (s, i) => {
            const prod = i.normU * i.normV;
            return `$u \\cdot v$ = **${fmt(i.dot, 2)}** · $\\|u\\|\\,\\|v\\|$ = ${fmt(prod, 2)} · ratio = **${prod > 0 ? fmt(i.dot / prod, 2) : 'undefined'}**`;
          },
        },
      }),
      goal: 'Drag v (keeping it non-zero) until the dot product is exactly 0.',
      done: (c, w) => Math.abs(w.dot) < 1e-9 && w.normU > 0 && w.normV > 0,
      solution: c => ({ u: c.u0, v: c.vOrth }),
      feedback: {
        right: md`
The dot product is 0 exactly when the two arrows are at a right angle: the figure marks the corner with a square.

On the way there, the ratio fell from near 1 (arrows almost aligned) to 0. Past the right angle it turns negative, down to $-1$ when the arrows point in opposite directions. The ratio never leaves the range from $-1$ to 1.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The angle between two vectors',
      body: md`
The ratio in the figure is the cosine of the **angle** $\omega$ between the two arrows:

$$\cos\omega = \frac{\qa{u} \cdot \qb{v}}{\|\qa{u}\|\,\|\qb{v}\|}$$

The top is the dot product of [[a:u]] and [[b:v]]; the bottom divides out their two lengths, so that only direction is left. The angle $\omega$ is the one marked at the origin, between 0° and 180°.

- $\cos\omega = 1$: same direction. $\cos\omega = -1$: opposite directions.
- Positive dot product: the angle is less than 90°. Negative: more than 90°.

The formula is a definition that works in any number of dimensions, where no protractor is available. With another inner product in place of the dot product (and its own norm), the same formula defines the angle for that inner product.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Orthogonal vectors and Cauchy–Schwarz',
      body: md`
Two vectors are **orthogonal**, written $u \perp v$, when their inner product is zero:

$$u \cdot v = 0$$

For non-zero vectors this means $\cos\omega = 0$, an angle of 90°. The zero vector is orthogonal to every vector.

A cosine must lie between $-1$ and 1. The formula for $\cos\omega$ can be trusted to respect that because of the **Cauchy–Schwarz inequality**, which holds for every pair of vectors and every inner product:

$$|u \cdot v| \le \|u\|\,\|v\|$$

The size of the dot product never exceeds the product of the lengths. The two sides are equal only when one vector is a multiple of the other, that is, when the arrows lie on one line.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Find the angle between $u = ${vec(c.eu)}$ and $v = ${vec(c.ev)}$, two vectors in three dimensions.`,
      lines: [
        c => md`Dot product: $u \cdot v = ${terms(c.eu, c.ev)} = ${c.eDot}$.`,
        c => md`Lengths: $\|u\| = \sqrt{${c.eu.map(x => x * x).join(' + ')}} = ${c.eNu}$ and $\|v\| = \sqrt{${c.ev.map(x => x * x).join(' + ')}} = ${c.eNv}$.`,
        c => md`Cosine: $\cos\omega = \dfrac{${c.eDot}}{${c.eNu} \cdot ${c.eNv}} \approx ${fmt(c.eCos, 3)}$. Cauchy–Schwarz holds: $${c.eDot} \le ${c.eNu * c.eNv}$.`,
        c => md`Angle: $\omega = \arccos(${fmt(c.eCos, 3)}) \approx ${fmt(c.eDeg, 1)}°$. The dot product is positive, so the angle is below 90°.`,
        c => md`Check with a longer arrow: for $2u = ${vec(c.eu2)}$ the dot product doubles to ${c.eDot2}, the length doubles to ${2 * c.eNu}, and the cosine is still ${fmt(c.eCos2, 3)}.`,
      ],
      ask: md`Why does the formula divide the dot product by the two lengths?`,
      options: [
        { text: 'The dot product grows with the lengths of the vectors. Dividing them out leaves a number that depends only on the directions', correct: true, why: md`Doubling $u$ doubled the dot product and did not turn $u$ at all. The division cancels that, which is why the angle is the same for $u$ and $2u$.` },
        { text: 'It is only a convenience: the dot product alone already tells you how similar the directions are', misconception: 'dot-product-is-similarity', why: md`The dot product alone mixes direction with length. Two long vectors at a wide angle can have a larger dot product than two short ones pointing the same way.` },
        { text: 'To convert the answer from radians to degrees', misconception: 'slip', why: md`Units of angle come in only at the last step, when the cosine is turned into an angle. The division is about removing length.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'cosine-step-by-step', support: true,
      title: 'Cosine, step by step',
      body: c => md`
The cosine of the angle between two vectors is $\cos\omega = \dfrac{u \cdot v}{\|u\|\,\|v\|}$.

Fill in the pieces for $u = ${vec(c.su)}$ and $v = ${vec(c.sv)}$.`,
      rows: ['$u \\cdot v$', '$\\|u\\|$', '$\\|v\\|$', '$\\cos\\omega$'],
      cols: ['value'],
      cells: c => [[{ value: c.sDot, tol: 0.01 }], [{ value: c.sNu, tol: 0.01 }], [{ value: c.sNv, tol: 0.01 }], [{ value: c.sCos, tol: 0.006 }]],
      hints: [c => md`$u \cdot v = ${terms(c.su, c.sv)}$, and each length is $\sqrt{${c.su[0] ** 2} + ${c.su[1] ** 2}}$.`],
      feedback: {
        right: c => md`$u \cdot v = ${c.sDot}$, both lengths are ${c.sNu}, and $\cos\omega = ${c.sDot}/${c.sNu * c.sNv} = ${fmt(c.sCos, 2)}$. A small positive cosine: the arrows are a little closer than a right angle.`,
        wrong: c => md`$u \cdot v = ${terms(c.su, c.sv)} = ${c.sDot}$. Each length is $\sqrt{${c.su[0] ** 2} + ${c.su[1] ** 2}} = ${c.sNu}$. Divide ${c.sDot} by ${c.sNu} × ${c.sNv}.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'entry-for-orthogonality',
      title: 'Make them orthogonal',
      body: c => md`For which value of $t$ is the vector $(t, ${c.tOther})$ orthogonal to $${vec(c.tFixed)}$?`,
      answer: c => ({ value: c.tAns, tol: 0.01 }),
      hints: [md`Orthogonal means the dot product is zero.`, c => md`Solve $${c.tFixed[0]}\,t + ${par(c.tFixed[1])} \cdot ${c.tOther} = 0$.`],
      feedback: {
        right: c => md`The dot product is $${c.tFixed[0]}t - ${-c.tFixed[1] * c.tOther}$, which is zero for $t = ${c.tAns}$. Orthogonality is one linear equation in the entries, so it can be solved for, not just checked.`,
        wrong: c => md`Write the dot product $${c.tFixed[0]} \cdot t + ${par(c.tFixed[1])} \cdot ${c.tOther}$ and set it equal to zero.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'cauchy-schwarz-equality',
      title: 'As negative as possible',
      body: c => md`
The Cauchy–Schwarz inequality says $|u \cdot v| \le \|u\|\,\|v\|$, so the dot product can never go below $-\|u\|\,\|v\|$.

Here $u = ${vec(c.cu)}$ is fixed. Drag $v$ to a non-zero vector for which $u \cdot v$ **equals** $-\|u\|\,\|v\|$, the lowest value its length allows.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'vectors', range: 5, snap: 0.5, showAngle: true,
          vectors: [{ id: 'u', value: c.cu, label: 'u', draggable: false }, { id: 'v', value: c.cv0, label: 'v', draggable: true }],
          readout: (s, i) => `$u \\cdot v$ = **${fmt(i.dot, 2)}** · $-\\|u\\|\\,\\|v\\|$ = **${fmt(-i.normU * i.normV, 2)}**`,
        },
      }),
      check: (c, w) => (!(w.normV > 0) ? { ok: false, msg: 'The zero vector gives 0 = 0, but the task asks for a non-zero v.' }
        : Math.abs(w.dot + w.normU * w.normV) < 1e-9 ? true
          : { ok: false, msg: 'The dot product is still above the lowest value this length of v allows. Change the direction of v.' }),
      solution: c => ({ v: c.cvSol }),
      hints: [md`Equality in Cauchy–Schwarz needs the two arrows on one line.`, md`For the negative sign, $v$ must point exactly opposite to $u$: a negative multiple of it.`],
      feedback: {
        right: (c, w) => md`Here $v$ is a negative multiple of $u$: the angle is 180°, the cosine is $-1$, and $u \cdot v = ${fmt(w.dot, 2)} = -\|u\|\,\|v\|$. Equality in Cauchy–Schwarz happens only on one line through the origin. In every other direction the dot product is strictly inside the bounds.`,
        wrong: md`Look at the angle. The dot product reaches its lowest value when the cosine is $-1$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'independent-versus-orthogonal',
      title: 'Orthogonal or merely independent',
      body: c => md`
The vectors $${vec(c.iu)}$ and $${vec(c.iv)}$ are linearly independent: neither is a multiple of the other. Their dot product is ${c.iDot}.

Which statement about two non-zero vectors is true?`,
      options: [
        { text: 'Orthogonal vectors are always linearly independent, but independent vectors need not be orthogonal', correct: true, why: md`If $u \perp v$ and $v = k\,u$, then $0 = u \cdot v = k\,\|u\|^2$ forces $k = 0$, so $v$ would be zero. Hence non-zero orthogonal vectors are never multiples of each other. The pair above shows that independence does not require a right angle.` },
        { text: 'Linearly independent and orthogonal mean the same thing', misconception: 'independent-is-orthogonal', why: md`Independent only means "not on one line". Any angle other than 0° or 180° will do, and orthogonal is the special case of 90°.` },
        { text: 'Independent vectors are always orthogonal, but orthogonal vectors may be dependent', misconception: 'independent-is-orthogonal', why: md`It is the other way round. The pair above is independent with a dot product of 1, so it is not orthogonal.` },
        { text: 'A dot product of zero means one of the two vectors is the zero vector', misconception: 'orthogonal-means-zero-vector', why: md`Unlike a product of two numbers, a dot product can be zero with both factors non-zero: $(1, 0) \cdot (0, 1) = 0$.` },
      ],
      hints: [md`Could two non-zero vectors on the same line have a dot product of zero?`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'orthogonal-under-other-inner-product',
      title: 'Orthogonal according to whom?',
      body: c => md`
The vectors $x = ${vec(c.ox)}$ and $y = ${vec(c.oy)}$ have dot product ${c.oDot}, so they are orthogonal for the dot product.

Now measure with the inner product $\langle x, y \rangle = x^\top A\,y$, where $A = ${mat(c.A)}$ is symmetric and positive definite. What is $\langle x, y \rangle$?`,
      answer: c => ({ value: c.oIp, tol: 0.01 }),
      hints: [md`Compute $A\,y$ first, then take its dot product with $x$.`, c => md`$A\,y = ${vec(c.Aoy)}$.`],
      feedback: {
        right: c => md`$A\,y = ${vec(c.Aoy)}$ and $x \cdot (A\,y) = ${c.oIp}$, which is not zero. The same two vectors are orthogonal for the dot product and not orthogonal for this inner product. Orthogonality, like length, is defined relative to an inner product.`,
        wrong: c => md`$A\,y = ${vec(c.Aoy)}$. Then $\langle x, y \rangle = ${terms(c.ox, c.Aoy)}$.`,
      },
    },
    {
      kind: 'table', phase: 'transfer', id: 'cosine-similarity-documents',
      title: 'Comparing documents',
      body: c => md`
A search system represents each document by how often four chosen words occur in it:

- document A: $${vec(c.dA)}$
- document B: $${vec(c.dB)}$, twice as long as A with the same mix of words
- document C: $${vec(c.dC)}$

The Euclidean distance from A to B is ${c.distAB}, and from A to C it is ${fmt(c.distAC, 2)}: nearly the same. Compute the cosine of the angle instead.`,
      rows: ['A and B', 'A and C'],
      cols: ['cosine of the angle'],
      cells: c => [[{ value: c.cosAB, tol: 0.006 }], [{ value: c.cosAC, tol: 0.006 }]],
      hints: [c => md`The lengths are $\|A\| = ${c.nA}$, $\|B\| = ${c.nB}$ and $\|C\| = ${c.nC}$.`, c => md`$A \cdot B = ${c.dotAB}$ and $A \cdot C = ${c.dotAC}$. Divide each by the product of the two lengths.`],
      feedback: {
        right: c => md`
$A \cdot B = ${c.dotAB}$ and $\|A\|\,\|B\| = ${c.nA * c.nB}$, so the cosine is ${fmt(c.cosAB, 2)}: B points in exactly the same direction as A. For C, ${c.dotAC}/${c.nA * c.nC} ≈ ${fmt(c.cosAC, 2)}.

Distance called B and C about equally far from A, because B is longer. The cosine ignores length and compares only the mix of words. This "cosine similarity" is the usual way to compare documents and other feature vectors whose overall size is not of interest.`,
        wrong: c => md`Use $\cos\omega = \dfrac{u \cdot v}{\|u\|\,\|v\|}$ with $\|A\| = ${c.nA}$, $\|B\| = ${c.nB}$, $\|C\| = ${c.nC}$, $A \cdot B = ${c.dotAB}$ and $A \cdot C = ${c.dotAC}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-angles-orthogonality',
      title: 'From memory',
      body: md`Without looking back: how is the angle between two vectors computed, what does orthogonal mean, and what does the Cauchy–Schwarz inequality say?`,
      model: md`
The cosine of the angle is the dot product divided by the product of the two lengths: $\cos\omega = \frac{u \cdot v}{\|u\|\,\|v\|}$. Dividing by the lengths leaves only direction.

Two vectors are orthogonal when their inner product is zero, which for non-zero vectors is a right angle. The Cauchy–Schwarz inequality, $|u \cdot v| \le \|u\|\,\|v\|$, guarantees that the cosine lies between $-1$ and 1, with equality only when the vectors lie on one line. Angles and orthogonality depend on which inner product is used.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The **angle** between two vectors comes from $\cos\omega = \dfrac{u \cdot v}{\|u\|\,\|v\|}$, in any number of dimensions.
- **Orthogonal** vectors have inner product zero. Non-zero orthogonal vectors are linearly independent; independent vectors need not be orthogonal.
- **Cauchy–Schwarz**: $|u \cdot v| \le \|u\|\,\|v\|$, with equality only for vectors on one line. It keeps the cosine between $-1$ and 1.
- The dot product alone mixes direction and length. The cosine removes length.
- A different inner product gives different angles and a different notion of orthogonal.

Next: using a right angle to find the point of a line or a plane that is closest to a given vector.`,
    },
  ],
};
