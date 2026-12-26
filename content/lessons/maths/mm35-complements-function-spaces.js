import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.map(tidy).join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.map(tidy).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;

// Composite Simpson rule on [a, b] with n (even) panels.
const simpson = (f, a, b, n = 2000) => {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
};
const PI = Math.PI;
const ip = (f, g) => simpson(x => f(x) * g(x), -PI, PI);

export default {
  id: 'mm35-complements-function-spaces',
  title: 'Orthogonal complements and inner products of functions',
  track: 'maths',
  minutes: 15,
  question: 'Everything perpendicular to a plane is one line, and a whole function can be treated as a vector. How do these two ideas give a way to split a vector or a function into a part you keep and a part you can discard?',
  summary: 'Find the orthogonal complement of a subspace and split a vector into a part inside and a part outside it, then use an integral as an inner product to test functions for orthogonality and project one onto sine terms.',
  prereqs: ['mm07-norms-inner-products', 'mm08-angles-orthogonality', 'mm09-projections'],
  sources: [{ book: 'mml', chapter: 3, section: '3.6' }, { book: 'mml', chapter: 3, section: '3.7' }],
  misconceptions: {
    'orthogonal-to-one-vector': 'Checking orthogonality against only one basis vector of the subspace',
    'complement-is-any-other-part': 'Treating any leftover direction as the orthogonal complement',
  },

  setup({ E }) {
    const L = E.linalg;
    const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
    const norm = v => Math.sqrt(dot(v, v));

    // Hook and example: a plane in R^3.
    const b1 = [1, 0, 1], b2 = [0, 1, 1];
    let nv = L.nullSpace([b1, b2])[0];
    if (nv[0] < 0) nv = nv.map(v => -v);
    nv = nv.map(tidy);
    const nCount = L.nullSpace([b1, b2]).length;
    const x = [3, 0, 0];
    const cc = tidy(dot(x, nv) / dot(nv, nv));
    const z = nv.map(v => tidy(cc * v));
    const u = x.map((v, i) => tidy(v - z[i]));
    const pr = L.project(x, [b1, b2]);
    const coords = pr.coords.map(tidy);

    // Explore in the plane.
    const line = [2, 1];
    const perp = [-1, 2];

    // Practice.
    const bigD = 7, bigM = 3;
    const wN = [2, 1, 2], xd = [3, 3, 3];
    const dist = norm(L.project(xd, [wN]).p);
    const distFormula = Math.abs(dot(xd, wN)) / norm(wN);
    const c1 = [1, 2, 0], c2 = [0, 1, 1];
    const good = L.nullSpace([c1, c2])[0].map(tidy);
    const goodV = good[0] < 0 ? good.map(v => -v) : good;
    const onlyFirst = [0, 0, 1];
    const wrongB = [2, -1, -1];
    const dots = v => [dot(v, c1), dot(v, c2)];

    // Functions.
    const sinF = x => Math.sin(x), cosF = x => Math.cos(x), id = x => x;
    const sinkx = k => x => Math.sin(k * x);
    const coskx = k => x => Math.cos(k * x);
    const ipSinCos = ip(sinF, cosF);
    const ipSinSin = ip(sinF, sinF);
    const ipOne = ip(() => 1, () => 1);
    const ipCos2 = ip(coskx(2), coskx(2));
    const ipSin12 = ip(sinF, sinkx(2));
    const ipSin15 = ip(sinF, sinkx(1.5));
    const ipSin35 = ip(sinF, sinkx(3.5));
    const nSamp = 1000;
    const h = (2 * PI) / nSamp;
    let sampled = 0;
    for (let i = 0; i < nSamp; i++) {
      const xi = -PI + i * h;
      sampled += xi * Math.sin(xi);
    }
    const sampledScaled = sampled * h;
    const ipXsin = ip(id, sinF);
    const ipX2 = ip(id, sinkx(2));

    // Projection of f(x) = x onto sin(kx).
    const K = 12;
    const coef = [];
    for (let k = 1; k <= K; k++) coef.push(ip(id, sinkx(k)) / ip(sinkx(k), sinkx(k)));
    const coefFormula = k => (2 * (k % 2 ? 1 : -1)) / k;
    const ipXcos = [1, 2, 3, 4].map(k => ip(id, coskx(k)));
    const partial = (xv, N) => {
      let s = 0;
      for (let k = 1; k <= N; k++) s += coef[k - 1] * Math.sin(k * xv);
      return s;
    };
    const errs = [];
    for (let N = 0; N <= K; N++) errs.push(simpson(xv => (xv - partial(xv, N)) ** 2, -PI, PI, 2000));
    const normSq = ip(id, id);
    const threshold = 2;
    const Nneed = errs.findIndex(e => e < threshold);
    const pythag = normSq - errs[K] - PI * coef.reduce((s, v) => s + v * v, 0);

    return {
      b1, b2, nv, nCount, x, cc, z, u, pr, coords, line, perp, dot,
      bigD, bigM, wN, xd, dist, distFormula, c1, c2, goodV, onlyFirst, wrongB, goodDots: dots(goodV), firstDots: dots(onlyFirst), wrongDots: dots(wrongB),
      ipSinCos, ipSinSin, ipOne, ipCos2, ipSin12, ipSin15, ipSin35, nSamp, sampledScaled, ipXsin, ipX2,
      K, coef, coefFormula, ipXcos, partial, errs, normSq, threshold, Nneed, pythag,
    };
  },

  claims: [
    c => c.nCount === 1 && c.dot(c.nv, c.b1) === 0 && c.dot(c.nv, c.b2) === 0,
    c => JSON.stringify(c.nv) === '[1,1,-1]' && c.cc === 1 && JSON.stringify(c.z) === '[1,1,-1]' && JSON.stringify(c.u) === '[2,-1,1]',
    c => JSON.stringify(c.coords) === '[2,-1]' && c.dot(c.u, c.nv) === 0,
    c => Math.abs(c.dot(c.perp, c.line)) === 0 && c.dot(c.line, c.line) === 5,
    c => c.bigD - c.bigM === 4,
    c => Math.abs(c.dist - 5) < 1e-9 && Math.abs(c.distFormula - 5) < 1e-9,
    c => JSON.stringify(c.goodDots) === '[0,0]' && c.firstDots[0] === 0 && c.firstDots[1] !== 0 && c.wrongDots[0] === 0 && c.wrongDots[1] !== 0,
    c => Math.abs(c.ipSinCos) < 1e-9 && Math.abs(c.ipSinSin - Math.PI) < 1e-6 && Math.abs(c.ipOne - 2 * Math.PI) < 1e-9 && Math.abs(c.ipCos2 - Math.PI) < 1e-6,
    c => Math.abs(c.ipSin12) < 1e-6 && Math.abs(c.ipSin15 - 1.6) < 1e-6 && c.ipSin35 > 0.1,
    c => Math.abs(c.ipXsin - 2 * Math.PI) < 1e-6 && Math.abs(c.sampledScaled - c.ipXsin) < 0.01,
    c => [1, 2, 3, 4, 5, 6].every(k => Math.abs(c.coef[k - 1] - c.coefFormula(k)) < 1e-6) && Math.abs(c.coef[1] + 1) < 1e-6,
    c => c.ipXcos.every(v => Math.abs(v) < 1e-6),
    c => c.errs.every((e, i) => i === 0 || e < c.errs[i - 1]) && Math.abs(c.errs[0] - (2 * Math.PI ** 3) / 3) < 1e-6,
    c => c.Nneed > 0 && c.errs[c.Nneed] < c.threshold && c.errs[c.Nneed - 1] >= c.threshold,
    c => Math.abs(c.pythag) < 1e-6,
    c => Math.abs(c.ipX2 + Math.PI) < 1e-6,
    c => c.errs.every((e, i) => i === 0 || Math.abs(c.errs[i - 1] - e - Math.PI * c.coef[i - 1] ** 2) < 1e-6),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A sheet and what sticks out of it',
      body: c => md`
In three dimensions, let $U$ be the plane through the origin spanned by $b_1 = ${vec(c.b1)}$ and $b_2 = ${vec(c.b2)}$.

Take a vector $z$ that is orthogonal to **every** vector in $U$: an arrow standing straight up out of the sheet. You can already guess there is such an arrow. What is not clear is how many independent ones there are, and whether every vector can be split into a piece in the sheet and a piece standing out of it.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How many directions stand out?',
      body: md`
$U$ is a plane in three dimensions. Consider all vectors orthogonal to every vector in $U$.

How many **linearly independent** vectors can you find in that set?`,
      options: [
        { text: 'One: they all lie on a single line', correct: true, why: md`A plane has dimension 2 in a space of dimension 3, and what is orthogonal to it has the remaining $3 - 2 = 1$ dimension. That line is the normal direction.` },
        { text: 'Two: the set is another plane', misconception: 'complement-is-any-other-part', why: md`Two independent vectors orthogonal to the plane would together with the plane's two directions give four independent vectors in a three-dimensional space.` },
        { text: 'None: only the zero vector is orthogonal to a whole plane', why: md`The zero vector is orthogonal to everything, but so is any arrow perpendicular to the sheet, like a flagpole on a table.` },
      ],
      reveal: md`The dimensions add up to three. First see the same idea in a plane, where it is easy to draw.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Everything orthogonal to a line',
      body: c => md`
In the plane, let $U$ be the line through the origin along $a = ${vec(c.line)}$. The widget draws $b$, its projection onto $U$, and the leftover part.

Drag $b$ and watch the projection. Look for the positions where the projection disappears.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'project', line: c.line, range: 4, snap: 0.5,
          readout: (s, info) => `b = (${s.b.join(', ')}), projection length ${num(info.projection.pNorm, 2)}, |b| = ${num(info.projection.bNorm, 2)}`,
          out: (s, info) => ({ pn: info.projection.pNorm, bn: info.projection.bNorm }),
        },
      }),
      goal: 'Place b (not at the origin) so that its projection onto the line is zero.',
      done: (c, w) => w.bn > 0.1 && w.pn / w.bn < 0.02,
      solution: c => ({ b: c.perp }),
      feedback: {
        right: c => md`
The projection vanishes when $b \cdot a = 0$. Such $b$ all lie on one line through the origin, perpendicular to $U$, for example $${vec(c.perp)}$: $${vec(c.perp)} \cdot ${vec(c.line)} = ${c.dot(c.perp, c.line)}$.

That perpendicular line is the **orthogonal complement** of $U$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The orthogonal complement',
      body: c => md`
For a subspace $\qa{U}$ of a $D$-dimensional space $V$, the **orthogonal complement** is

$$\qa{U}^{\perp} = \{\,z \in V : \langle z, u\rangle = 0 \text{ for every } u \in \qa{U}\,\}$$

It is itself a subspace, of dimension $D - \dim \qa{U}$. The only vector in both is $0$, since a vector orthogonal to itself has $\langle v, v\rangle = 0$.

Together they split every vector in exactly one way:

$$x = \qa{u} + \qb{z}, \qquad \qa{u} \in U, \quad \qb{z} \in U^{\perp}$$

The part $\qa{u}$ is the orthogonal projection of $x$ onto $U$ (from the lesson on projections) and $\qb{z}$ is the leftover, which lies in $U^{\perp}$.

**Normal vector.** If $\dim U = D - 1$, then $U^{\perp}$ is a line. A vector $n$ along it is a **normal vector**, and $U$ is exactly the set of $x$ with $\langle n, x\rangle = 0$. In the plane of the hook, $n$ is the flagpole. Testing orthogonality to a basis $(b_1, \dots, b_k)$ of $U$ is enough, because $\langle z, \lambda_1 b_1 + \dots + \lambda_k b_k\rangle$ is a combination of the $\langle z, b_i\rangle$.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Let $U = \operatorname{span}\{${vec(c.b1)}, ${vec(c.b2)}\}$ in $\mathbb{R}^3$. Split $x = ${vec(c.x)}$ into a part in $U$ and a part in $U^{\perp}$.`,
      lines: [
        c => md`$U^{\perp}$ consists of the $z$ with $b_1 \cdot z = 0$ and $b_2 \cdot z = 0$: the null space of $${mat([c.b1, c.b2])}$. It is a single line (dimension $3 - 2 = 1$) spanned by $n = ${vec(c.nv)}$. Check: $b_1 \cdot n = ${c.dot(c.b1, c.nv)}$ and $b_2 \cdot n = ${c.dot(c.b2, c.nv)}$.`,
        c => md`The part of $x$ in $U^{\perp}$ is a multiple of $n$: $z = \dfrac{x \cdot n}{n \cdot n}\, n = \dfrac{${c.dot(c.x, c.nv)}}{${c.dot(c.nv, c.nv)}}\, n = ${vec(c.z)}$.`,
        c => md`The rest is $u = x - z = ${vec(c.u)}$.`,
        c => md`Check that $u$ is in $U$: $u = ${c.coords[0]}\, b_1 + (${c.coords[1]})\, b_2 = ${vec(c.u)}$, and $u \cdot n = ${c.dot(c.u, c.nv)}$.`,
        c => md`So $${vec(c.x)} = ${vec(c.u)} + ${vec(c.z)}$, with the first piece in the plane and the second along the normal.`,
      ],
      ask: md`Why was it enough to require $z \cdot b_1 = 0$ and $z \cdot b_2 = 0$, instead of checking every vector in $U$?`,
      options: [
        { text: 'Every vector in U is λ₁b₁ + λ₂b₂, so z·u = λ₁(z·b₁) + λ₂(z·b₂) is zero as well', correct: true, why: md`The inner product is linear in each argument, so orthogonality to a spanning set carries over to everything it spans.` },
        { text: 'Because b₁ and b₂ are the only vectors in U', misconception: 'slip', why: md`$U$ contains infinitely many vectors. $b_1$ and $b_2$ only span it.` },
        { text: 'Because being orthogonal to just one of them, say b₁, would already be enough', misconception: 'orthogonal-to-one-vector', why: md`It would not: a vector can be orthogonal to $b_1$ and still tilt over $b_2$, and then it is not orthogonal to all of $U$. You need every basis vector.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'complement-dimension', support: true,
      body: c => md`
$U$ is a subspace of dimension ${c.bigM} inside $\mathbb{R}^{${c.bigD}}$.

What is the dimension of its orthogonal complement $U^{\perp}$?`,
      answer: c => ({ value: c.bigD - c.bigM, tol: 0.01 }),
      hints: [md`A subspace and its complement together account for the dimension of the whole space.`],
      feedback: {
        right: c => md`$\dim U + \dim U^{\perp} = ${c.bigD}$, so $\dim U^{\perp} = ${c.bigD} - ${c.bigM} = ${c.bigD - c.bigM}$.`,
        wrong: c => md`The dimensions add up to the dimension of the whole space, ${c.bigD}.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'distance-to-plane',
      body: c => md`
The plane $U$ in $\mathbb{R}^3$ through the origin has normal vector $n = ${vec(c.wN)}$.

How far is the point $x = ${vec(c.xd)}$ from the plane? That is the length of the part of $x$ that lies in $U^{\perp}$.`,
      answer: c => ({ value: c.dist, tol: 0.02 }),
      hints: [md`The part in $U^{\perp}$ is the projection of $x$ onto the line along $n$.`, c => md`Its length is $|x \cdot n| / \|n\|$. Here $x \cdot n = ${c.dot(c.xd, c.wN)}$ and $\|n\| = ${Math.sqrt(c.dot(c.wN, c.wN))}$.`],
      feedback: {
        right: c => md`$|x \cdot n| / \|n\| = ${c.dot(c.xd, c.wN)} / ${Math.sqrt(c.dot(c.wN, c.wN))} = ${c.dist}$. The rest of $x$ is the piece in the plane, and the two pieces are orthogonal.`,
        wrong: c => md`The distance to the plane is the length of the component along the normal: $|x \cdot n| / \|n\|$ with $x \cdot n = ${c.dot(c.xd, c.wN)}$ and $\|n\| = ${Math.sqrt(c.dot(c.wN, c.wN))}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'in-complement',
      body: c => md`
$U$ is spanned by $${vec(c.c1)}$ and $${vec(c.c2)}$ in $\mathbb{R}^3$.

Which vector lies in $U^{\perp}$?`,
      options: c => [
        { text: vec(c.goodV), correct: true, why: md`Its dot products with the two spanning vectors are $${c.goodDots[0]}$ and $${c.goodDots[1]}$. Orthogonal to both, so to all of $U$.` },
        { text: vec(c.onlyFirst), misconception: 'orthogonal-to-one-vector', why: md`Its dot product with $${vec(c.c1)}$ is $${c.firstDots[0]}$, but with $${vec(c.c2)}$ it is $${c.firstDots[1]}$. Orthogonal to one basis vector only.` },
        { text: vec(c.wrongB), misconception: 'orthogonal-to-one-vector', why: md`The dot products are $${c.wrongDots[0]}$ and $${c.wrongDots[1]}$: it is orthogonal to the first spanning vector and not to the second.` },
        { text: vec(c.c1), why: md`A vector of $U$ is not orthogonal to $U$: its dot product with itself is ${c.dot(c.c1, c.c1)}, not zero.` },
      ],
      hints: [md`Compute the dot product of each candidate with both spanning vectors. Both must be zero.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'sin-cos-orthogonal',
      title: 'A function is a very long vector',
      body: c => md`
A vector in $\mathbb{R}^n$ is a list of $n$ values and its dot product is a sum of products. A function on an interval lists a value at **every** point, and the sum becomes an integral:

$$\langle u, v\rangle = \int_a^b u(x)\,v(x)\,dx$$

Norm and orthogonality follow as before. Sampling shows the link: for $x$ and $\sin x$ on $[-\pi, \pi]$, ${c.nSamp} equally spaced samples, multiplied entry by entry, added and scaled by the spacing, give ${fmt(c.sampledScaled, 3)}; the integral is ${fmt(c.ipXsin, 3)}.

Is $\sin x$ orthogonal to $\cos x$ on $[-\pi, \pi]$?`,
      options: c => [
        { text: 'Yes: the product sin x cos x is odd, so its positive and negative areas cancel', correct: true, why: md`An odd function has $f(-x) = -f(x)$, so its integral over an interval symmetric about 0 is zero. Numerically the inner product is ${fmt(Math.abs(c.ipSinCos) < 1e-9 ? 0 : c.ipSinCos, 3)}.` },
        { text: 'No: the two curves cross, so their inner product is positive', why: md`Curves crossing says nothing about the inner product. What matters is the signed area under the product, and here the product is odd and its signed area is zero.` },
        { text: 'No: sin x is large exactly where cos x is small, so the product is never zero', why: md`The product $\sin x\cos x$ is positive on some stretches and negative on others, and the two kinds of area exactly cancel.` },
        { text: 'Yes, and so is sin x with sin x, since orthogonality only needs the same period', why: md`The inner product of $\sin x$ with itself is $\int \sin^2 x\,dx = ${fmt(c.ipSinSin, 3)} > 0$, its squared norm. Only different members of a family can be orthogonal.` },
      ],
      hints: [md`Check whether the integrand $\sin x \cos x$ is odd or even.`],
    },
    {
      kind: 'interact', phase: 'transfer', id: 'sin-orthogonal-family',
      title: 'Which frequencies are orthogonal to sin x?',
      body: md`
The curves are $f(x) = \sin x$ and $g(x) = \sin(kx)$. The third curve is the product $f g$; the inner product on $[-\pi, \pi]$ is its signed area, computed numerically.

Set $k$ to a frequency other than 1 for which $g$ is orthogonal to $f$.`,
      widget: () => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [{ id: 'k', label: 'frequency k', min: 0.5, max: 4, step: 0.5, value: 1 }],
          view: s => {
            const prod = x => Math.sin(x) * Math.sin(s.k * x);
            const val = simpson(prod, -PI, PI, 800);
            return {
              x: [-PI, PI], y: [-1.6, 1.6], xLabel: 'x',
              curves: [
                { fn: x => Math.sin(x), label: 'sin x', color: 0 },
                { fn: x => Math.sin(s.k * x), label: 'sin kx', color: 1, dash: true },
                { fn: prod, label: 'product', color: 2, area: true },
              ],
              readout: md`$\langle f, g\rangle = ${num(Math.abs(val) < 1e-9 ? 0 : val, 3)}$ for $k = ${num(s.k)}$.`,
              out: { ipv: val },
            };
          },
        },
      }),
      check: (c, w) => (w.k !== 1 && Math.abs(w.ipv) < 1e-6 ? true
        : { ok: false, msg: w.k === 1 ? 'With k = 1 the function is f itself: its inner product with f is the squared norm, not zero.' : 'The signed area is not zero yet. Try other values of k.' }),
      solution: () => ({ k: 2 }),
      hints: [md`Try a few values. Whole numbers and half-integers behave differently.`],
      feedback: {
        right: c => md`The whole-number frequencies $k = 2, 3, 4$ give zero: the positive and negative areas cancel exactly. For $k = 1.5$ the inner product is ${fmt(c.ipSin15, 2)}, so $\sin x$ and $\sin 1.5x$ are **not** orthogonal on this interval. The family $\sin x, \sin 2x, \sin 3x, \dots$ is orthogonal on $[-\pi, \pi]$, and each has $\|\sin kx\|^2 = \pi$.`,
        wrong: md`Look at the signed area of the product curve. It is zero when the positive and negative lobes balance.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'coefficient-x-sin2x',
      title: 'Projecting a function onto sine terms',
      body: c => md`
On $[-\pi, \pi]$ the functions $\sin x, \sin 2x, \sin 3x, \dots$ are orthogonal, each with $\|\sin kx\|^2 = \pi$. The projection formula from before then works term by term: $f$ projected onto $\sin kx$ has coefficient

$$c_k = \frac{\langle f, \sin kx\rangle}{\langle \sin kx, \sin kx\rangle}$$

Take $f(x) = x$. Numerical integration gives $\int_{-\pi}^{\pi} x \sin 2x\,dx = ${fmt(c.ipX2, 3)}$.

What is the coefficient $c_2$ of $\sin 2x$?`,
      answer: c => ({ value: c.coef[1], tol: 0.02 }),
      hints: [md`Divide the inner product by the squared norm $\pi$ of $\sin 2x$.`],
      feedback: {
        right: c => md`$c_2 = ${fmt(c.ipX2, 3)} / \pi = ${fmt(c.coef[1], 0)}$. For this $f$, $c_k = 2(-1)^{k+1}/k$: the coefficients alternate in sign and shrink like $1/k$. Cosine and constant terms get coefficient zero here, because $x\cos kx$ is odd.`,
        wrong: md`Divide the inner product $\langle f, \sin 2x\rangle$ by the squared norm $\langle \sin 2x, \sin 2x\rangle = \pi$, as in any projection onto an orthogonal basis vector.`,
      },
    },
    {
      kind: 'interact', phase: 'transfer', id: 'fourier-terms',
      title: 'How many terms?',
      body: c => md`
The dashed curve is $f(x) = x$ and the solid curve is its projection $f_N$ onto $\sin x, \dots, \sin Nx$. The readout is the squared distance $\|f - f_N\|^2$, computed by numerical integration.

Choose the smallest number of terms $N$ for which the squared distance is **below ${c.threshold}**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [{ id: 'N', label: 'terms N', type: 'stepper', min: 0, max: c.K, value: 0, interval: 600 }],
          view: s => ({
            x: [-PI, PI], y: [-4, 4], xLabel: 'x',
            curves: [
              { fn: x => x, label: 'f(x) = x', color: 1, dash: true },
              { fn: x => c.partial(x, s.N), label: 'f_N', color: 0 },
            ],
            readout: md`$N = ${s.N}$: $\|f - f_N\|^2 = ${num(c.errs[s.N], 2)}$, compared with $\|f\|^2 = ${num(c.normSq, 2)}$.`,
            out: { err: c.errs[s.N] },
          }),
        },
      }),
      check: (c, w) => (w.N === c.Nneed ? true
        : { ok: false, msg: w.err < c.threshold ? 'That works, but it is not the smallest N: step back and check one fewer term.' : 'The squared distance is still at or above the target. Add terms.' }),
      solution: c => ({ N: c.Nneed }),
      hints: [md`Step through $N$ and watch the readout fall. It is non-increasing, since each term is an orthogonal addition.`],
      feedback: {
        right: c => md`With $N = ${c.Nneed}$ the squared distance is ${fmt(c.errs[c.Nneed], 2)}, and with one term fewer it is ${fmt(c.errs[c.Nneed - 1], 2)}. The fit is poor near $\pm\pi$ because every sine term is zero there while $f$ is not, so convergence there is slow. By Pythagoras, adding the term $k$ lowers the squared distance by exactly $\pi c_k^2$, so it never goes up.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-complement-functions',
      title: 'From memory',
      body: md`Without looking back: what is the orthogonal complement of a subspace, how do you split a vector with it, and how does an integral turn functions into vectors you can project?`,
      model: md`
The orthogonal complement $U^{\perp}$ is the set of vectors orthogonal to every vector in $U$. It has dimension $D - \dim U$, meets $U$ only at $0$, and every $x$ splits uniquely as $x = u + z$ with $u \in U$ (the projection) and $z \in U^{\perp}$. For a plane in 3D, $U^{\perp}$ is the line along its normal vector.

For functions on $[a, b]$ the inner product is $\int_a^b u(x)v(x)\,dx$. With it, $\sin x$ and $\cos x$ are orthogonal on $[-\pi, \pi]$, and so are $\sin kx$ for different whole $k$. Projecting $f$ onto such an orthogonal family gives coefficients $\langle f, s_k\rangle / \langle s_k, s_k\rangle$: this is the beginning of a Fourier series.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- $U^{\perp}$ is every vector orthogonal to all of $U$. It is a subspace of dimension $D - \dim U$ and meets $U$ only at $0$.
- Every $x$ splits uniquely into a part in $U$ (its projection) and a part in $U^{\perp}$. For a hyperplane, $U^{\perp}$ is the line of its normal vector.
- To test membership of $U^{\perp}$, check orthogonality against **every** basis vector of $U$.
- For functions, $\langle u, v\rangle = \int_a^b u v\,dx$. On $[-\pi, \pi]$, $\sin$ and $\cos$ are orthogonal, as are $\sin kx$ for different whole $k$. Orthogonality depends on the interval.
- Projecting onto an orthogonal family of functions uses the same coefficient formula as vectors: this is the start of Fourier series.

Next: orthonormal bases and rotations.`,
    },
  ],
};
