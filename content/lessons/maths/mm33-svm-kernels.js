import { md, fmt, pct, num } from '../../../app/runtime/md.js';

const vec = v => `(${v.join(', ')})`;

// The 2-D figure uses one scale on both axes.
const W = 640, H = 460, YR = [-3.8, 3.8];
const XSPAN = ((YR[1] - YR[0]) * (W - 58 - 18)) / (H - 14 - 46);
const XR = [-XSPAN / 2, XSPAN / 2];

// Explore: one measurement, lifted to the pair (x, x²), with a horizontal line to place.
const liftFigure = c => ({
  type: 'fnplot',
  params: {
    height: 380,
    controls: [{ id: 'lift', label: 'lift (height = lift × x²)', min: 0, max: 1, step: 0.05, value: 0 }],
    handles: [{ id: 'cut', axis: 'y', value: c.cutStart, label: 'height of the separating line', color: 2, clamp: [0.2, 8.8] }],
    view: s => {
      const h = x => s.lift * x * x;
      const wrong = c.inner.filter(x => h(x) >= s.cut).length + c.outer.filter(x => h(x) <= s.cut).length;
      const lifted = s.lift === 1, root = Math.sqrt(s.cut);
      return {
        x: [-3.5, 3.5], y: [-0.6, 9], xLabel: 'deviation x (mm)', yLabel: 'second coordinate',
        curves: [{ fn: h, color: 'var(--muted)', width: 1.2 }],
        points: [
          { xs: c.inner, ys: c.inner.map(h), color: 0, r: 5, opacity: 1 },
          { xs: c.outer, ys: c.outer.map(h), color: 1, r: 5, opacity: 1 },
        ],
        segments: lifted && wrong === 0 ? [-root, root].map(x => ({ x1: x, y1: 0, x2: x, y2: s.cut, dash: '4 4', color: 2 })) : [],
        texts: lifted && wrong === 0 ? [{ x: root, y: 0, text: `x = ±${num(root, 2)}`, dx: 6, dy: -6 }] : [],
        legend: [
          { label: 'sound (+1)', color: 0, kind: 'dot' },
          { label: 'faulty (−1)', color: 1, kind: 'dot' },
          { label: 'separating line (drag it)', color: 2, kind: 'line' },
        ],
        readout: md`Each part is drawn at (x, ${num(s.lift, 2)} × x²). Parts on the wrong side of the line: **${wrong}** of ${c.inner.length + c.outer.length}.`,
        out: { wrong, lifted },
      };
    },
  },
});

// Practice: decision regions of an RBF-kernel SVM for a few kernel widths, fitted once in setup.
const rbfFigure = c => ({
  type: 'fnplot',
  params: {
    width: W, height: H,
    controls: [{ id: 'ell', label: 'kernel width ℓ', options: c.rbf.map(f => f.ell), value: c.rbf[0].ell }],
    view: s => {
      const f = c.rbf.find(r => r.ell === s.ell);
      const pick = lab => c.train.X.filter((_, i) => c.train.y[i] === lab);
      return {
        x: XR, y: YR, xLabel: 'deviation x₁ (mm)', yLabel: 'deviation x₂ (mm)',
        rects: f.rects,
        points: [
          { xs: pick(1).map(p => p[0]), ys: pick(1).map(p => p[1]), color: 0, r: 4.5, opacity: 1 },
          { xs: pick(-1).map(p => p[0]), ys: pick(-1).map(p => p[1]), color: 1, r: 4.5, opacity: 1 },
        ],
        legend: [
          { label: 'sound (+1)', color: 0, kind: 'dot' },
          { label: 'faulty (−1)', color: 1, kind: 'dot' },
          { label: 'region classified sound', color: 0, kind: 'box' },
          { label: 'region classified faulty', color: 1, kind: 'box' },
        ],
        readout: md`ℓ = **${f.ell}**: correct on ${pct(f.trainAcc)} of the ${c.train.X.length} training parts and on **${pct(f.testAcc)}** of ${c.test.X.length} new parts. Support vectors: ${f.nSupport} of ${c.train.X.length}.`,
        out: { testAcc: f.testAcc, trainAcc: f.trainAcc },
      };
    },
  },
});

export default {
  id: 'mm33-svm-kernels',
  title: 'The dual SVM and kernels',
  track: 'maths',
  minutes: 15,
  question: 'A support vector machine draws a straight boundary. How can the same machine draw a curved one without being rebuilt?',
  summary: 'Write the SVM as a weighted sum over training points, replace its inner products with a kernel to get curved boundaries, and choose the width of an RBF kernel.',
  prereqs: ['mm32-svm-margin', 'mm07-norms-inner-products', 'mm24-lagrange', 'mm25-convexity'],
  sources: [{ book: 'mml', chapter: 12, section: '12.3' }, { book: 'mml', chapter: 12, section: '12.4' }],
  misconceptions: {
    'kernel-is-feature-map': 'Taking a kernel for the feature map itself, rather than an inner product of two mapped points',
    'narrow-kernel-better': 'Judging an RBF kernel width by the training accuracy, which a very narrow kernel maximises by memorising',
    'linear-feature-helps': 'Expecting a new feature that is a linear function of the old ones to make data separable',
  },

  setup({ E }) {
    const ml = E.ml, sum = E.summary.sum, r1 = v => Math.round(v * 10) / 10;
    const dot = (a, b) => sum(a.map((v, i) => v * b[i]));

    // One measurement: sound parts near the target, faulty parts off on either side.
    const inner = [-0.9, -0.4, 0.1, 0.5, 1.0], outer = [-2.7, -2.2, -1.8, 1.9, 2.3, 2.8];
    const gap = [Math.max(...inner.map(x => x * x)), Math.min(...outer.map(x => x * x))];
    const cutStart = 6, cutSol = 2;
    const sorted = [...inner.map(x => [x, 1]), ...outer.map(x => [x, -1])].sort((a, b) => a[0] - b[0]).map(p => p[1]);
    const labelChanges = sorted.filter((v, i) => i > 0 && v !== sorted[i - 1]).length;
    // A linear SVM on the lifted points separates them.
    const liftedX = [...inner, ...outer].map(x => [x, x * x]), liftedY = [...inner.map(() => 1), ...outer.map(() => -1)];
    const liftedFit = ml.svmLinear(liftedX, liftedY, { C: Infinity });
    const liftedOk = liftedX.every((p, i) => liftedY[i] * liftedFit.decision(p) > 0.999);

    // The dual view on four points.
    const d = { X: [[0, 0], [1, 1], [3, 3], [4, 3]], y: [-1, -1, 1, 1] };
    const dFit = ml.svmLinear(d.X, d.y, { C: Infinity });
    d.alphas = dFit.alphas; d.w = dFit.w; d.b = dFit.b; d.support = dFit.support;
    d.wFromAlphas = [0, 1].map(j => sum(d.X.map((p, i) => d.alphas[i] * d.y[i] * p[j])));
    d.q = [2, 3];
    d.fPrimal = dot(d.w, d.q) + d.b;
    d.fDual = sum(d.X.map((p, i) => d.alphas[i] * d.y[i] * dot(p, d.q))) + d.b;

    // Worked example: a kernel that equals an inner product of mapped points.
    const phi = v => [v[0] * v[0], Math.SQRT2 * v[0] * v[1], v[1] * v[1]];
    const ex = { a: [1, 2], b: [3, 1] };
    ex.ab = dot(ex.a, ex.b); ex.k = ml.kernels.poly(2, 0)(ex.a, ex.b);
    ex.phiA = phi(ex.a); ex.phiB = phi(ex.b);
    ex.terms = ex.phiA.map((v, i) => v * ex.phiB[i]);
    ex.viaPhi = sum(ex.terms);

    // Practice: the kernel of the lift (x, x²).
    const p1 = { x: 2, z: 3 };
    p1.k = p1.x * p1.z + (p1.x * p1.z) ** 2;
    p1.viaPhi = dot([p1.x, p1.x ** 2], [p1.z, p1.z ** 2]);

    // Practice: a kernel decision from three support vectors.
    const dec = { alpha: [0.5, 1.0, 1.5], y: [1, 1, -1], k: [0.8, 0.1, 0.2], b: -0.5 };
    dec.terms = dec.alpha.map((a, i) => a * dec.y[i] * dec.k[i]);
    dec.sum = sum(dec.terms); dec.f = dec.sum + dec.b;
    dec.balance = sum(dec.alpha.map((a, i) => a * dec.y[i]));

    // Practice: an RBF kernel value.
    const rb = { a: [1, 2], b: [4, 6], ell: 5, narrow: 1 };
    rb.d2 = sum(rb.a.map((v, i) => (v - rb.b[i]) ** 2));
    rb.k = ml.kernels.rbf(1 / (2 * rb.ell ** 2))(rb.a, rb.b);
    rb.kNarrow = ml.kernels.rbf(1 / (2 * rb.narrow ** 2))(rb.a, rb.b);

    // RBF-kernel SVMs on 40 simulated parts with two measurements: sound in the middle, faulty all around.
    const rng = new E.RNG('rbf-a');
    const gen = n => {
      const X = [], y = [];
      for (let i = 0; i < n; i++) {
        const isIn = i % 2 === 0;
        const rad = isIn ? Math.abs(rng.normal(0, 0.75)) : rng.normal(2.3, 0.45), ang = rng.unif(0, 2 * Math.PI);
        X.push([r1(rad * Math.cos(ang)), r1(rad * Math.sin(ang))]); y.push(isIn ? 1 : -1);
      }
      return { X, y };
    };
    const train = gen(40), test = gen(300);
    const C = 1, nx = 48, ny = 34;
    const rbf = [0.1, 0.3, 1, 5].map(ell => {
      const f = ml.svmKernel(train.X, train.y, { C, kernel: ml.kernels.rbf(1 / (2 * ell * ell)) });
      const acc = s => s.X.filter((p, i) => (f.decision(p) > 0 ? 1 : -1) === s.y[i]).length / s.X.length;
      // Decision regions on a coarse grid, with runs of equal cells in a row merged into one rectangle.
      const rects = [], dx = (XR[1] - XR[0]) / nx, dy = (YR[1] - YR[0]) / ny;
      let soundCells = 0;
      for (let j = 0; j < ny; j++) {
        const signs = Array.from({ length: nx }, (_, i) => (f.decision([XR[0] + (i + 0.5) * dx, YR[0] + (j + 0.5) * dy]) > 0 ? 1 : -1));
        soundCells += signs.filter(v => v > 0).length;
        for (let i = 0, from = 0; i <= nx; i++) {
          if (i === nx || signs[i] !== signs[from]) {
            rects.push({ x1: XR[0] + from * dx, x2: XR[0] + i * dx, y1: YR[0] + j * dy, y2: YR[0] + (j + 1) * dy, color: signs[from] > 0 ? 0 : 1, opacity: signs[from] > 0 ? 0.38 : 0.16 });
            from = i;
          }
        }
      }
      return { ell, trainAcc: acc(train), testAcc: acc(test), nSupport: f.support.length, rects, soundShare: soundCells / (nx * ny) };
    });
    const best = rbf.reduce((a, f) => (f.testAcc > a.testAcc ? f : a));

    // Transfer: a kernel on documents.
    const docs = { A: 'red red blue', B: 'red blue blue green' };
    const words = ['red', 'blue', 'green'];
    const count = s => words.map(w => s.split(' ').filter(v => v === w).length);
    docs.cA = count(docs.A); docs.cB = count(docs.B); docs.k = dot(docs.cA, docs.cB);

    return { inner, outer, gap, cutStart, cutSol, labelChanges, liftedOk, d, ex, p1, dec, rb, train, test, C, rbf, best, docs, words };
  },

  claims: [
    c => c.labelChanges === 2,                                        // no single threshold separates the 1-D data
    c => c.gap[0] < c.cutSol && c.cutSol < c.gap[1] && !(c.cutStart < c.gap[1]),
    c => c.liftedOk,
    c => c.d.support.join() === '1,2' && Math.abs(c.d.alphas[1] - 0.25) < 1e-6 && Math.abs(c.d.alphas[2] - 0.25) < 1e-6 && c.d.alphas[0] === 0 && c.d.alphas[3] === 0,
    c => Math.abs(c.d.w[0] - 0.5) < 1e-6 && Math.abs(c.d.w[1] - 0.5) < 1e-6 && Math.abs(c.d.b + 2) < 1e-6,
    c => c.d.wFromAlphas.every((v, j) => Math.abs(v - c.d.w[j]) < 1e-9) && Math.abs(c.d.fPrimal - c.d.fDual) < 1e-9 && Math.abs(c.d.fPrimal - 0.5) < 1e-6,
    c => c.ex.ab === 5 && c.ex.k === 25 && Math.abs(c.ex.viaPhi - 25) < 1e-9 && Math.abs(c.ex.terms[1] - 12) < 1e-9,
    c => c.p1.k === 42 && c.p1.viaPhi === 42,
    c => Math.abs(c.dec.sum - 0.2) < 1e-12 && Math.abs(c.dec.f + 0.3) < 1e-12 && Math.abs(c.dec.balance) < 1e-12,
    c => c.rb.d2 === 25 && Math.abs(c.rb.k - Math.exp(-0.5)) < 1e-12 && c.rb.kNarrow < 1e-5,
    c => c.train.X.every(p => Math.abs(p[0]) < XR[1] - 0.2 && Math.abs(p[1]) < YR[1] - 0.2),
    // the narrowest kernel memorises: perfect on the training parts, clearly worse on new ones
    c => c.rbf[0].trainAcc === 1 && c.rbf[0].testAcc < c.best.testAcc - 0.15,
    // the widest kernel cannot bend enough at this C
    c => c.rbf[3].trainAcc < 0.8 && c.rbf[3].testAcc < c.best.testAcc - 0.15,
    c => c.best.ell === 1 && c.rbf.every(f => f === c.best || f.testAcc < c.best.testAcc - 0.01),
    c => c.rbf[0].soundShare < c.best.soundShare / 2,
    c => c.docs.cA.join() === '2,1,0' && c.docs.cB.join() === '1,2,1' && c.docs.k === 4,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A group in the middle',
      body: c => md`
A part is measured once: its deviation $x$ from the target size, in millimetres. Parts close to the target are **sound**. Parts too small or too large are **faulty**.

For ${c.inner.length + c.outer.length} inspected parts, the sound ones have $x$ of ${c.inner.join(', ')} and the faulty ones ${c.outer.join(', ')}.

A linear classifier on one measurement is a single threshold: everything below it is one class, everything above it the other. Here the sound parts sit **between** the faulty ones, so no threshold separates them.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'One extra feature',
      body: md`
You may give every part one extra feature computed from its $x$, and then use a straight line in the plane of $x$ and the new feature.

Which extra feature lets a straight line separate sound parts (near $x = 0$) from faulty parts (far from 0 on either side)?`,
      options: [
        { text: 'x², the square of the deviation', correct: true, why: md`The square is small for the sound parts and large for the faulty ones on both sides, so a line at constant height splits them.` },
        { text: '2x + 1, a rescaled and shifted copy of x', misconception: 'linear-feature-helps', why: md`The points $(x, 2x + 1)$ all lie on one straight line, in the same order as before. The sound parts are still in the middle of it, and no line cuts out the middle of a line.` },
        { text: 'None: a linear classifier cannot separate these parts whatever is added', why: md`It cannot in the original measurement. A feature that is not a linear function of $x$ changes the geometry.` },
      ],
      reveal: md`Next you will lift the points off the axis and see it happen.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Lift, then separate',
      body: md`
The parts start on the horizontal axis, at their deviation $x$. The slider raises each part to a height proportional to $x^2$. The horizontal line is a linear classifier in the lifted picture: drag it up or down.`,
      widget: c => liftFigure(c),
      goal: 'Lift the parts fully (lift = 1) and place the line so that every sound part is below it and every faulty part above it.',
      done: (c, w) => w.lifted && w.wrong === 0,
      solution: c => ({ lift: 1, cut: c.cutSol }),
      feedback: {
        right: c => md`
In the plane of $(x, x^2)$ a straight line separates the two groups: any height between ${fmt(c.gap[0], 2)} and ${fmt(c.gap[1], 2)} works.

Seen from the original axis, the rule "$x^2$ below the line" is "$x$ between two thresholds", marked by the dashed drops. A classifier that is **linear in the new features** is **not linear in the original measurement**. The map $x \mapsto (x, x^2)$ that produced the new features is a **feature map**, written $\phi$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The dual view of the SVM',
      body: md`
The maximum-margin problem has one constraint per training point, $y_i\,(w^\top x_i + b) \ge 1$. Give each constraint a multiplier $\alpha_i \ge 0$. Setting the gradient of the Lagrangian with respect to $w$ to zero gives

$$w = \sum_i \alpha_i\, y_i\, x_i$$

The weight vector is a **weighted sum of training points**, and $\alpha_i > 0$ only for the support vectors. Put into the classifier:

$$f(x) = \sum_i \alpha_i\, y_i\, \langle x_i, x\rangle + b$$

The multipliers are found from a second optimisation problem, the **dual**, which reaches the same optimum because the SVM problem is convex. In it the training inputs occur only in the products $\langle x_i, x_j\rangle$.

So in training and in prediction alike, the inputs appear **only inside inner products** of two inputs.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Kernels',
      body: md`
To get a curved boundary, train the SVM on mapped points $\phi(x)$ instead of $x$. In the dual, that changes one thing: every $\langle x_i, x_j\rangle$ becomes $\langle \phi(x_i), \phi(x_j)\rangle$.

A **kernel** is a function of two inputs that returns this inner product directly:

$$k(x, x') = \langle \phi(x), \phi(x')\rangle$$

For the lift you used, $\phi(x) = (x, x^2)$, so $k(x, x') = x x' + x^2 x'^2$: one line of arithmetic on the original numbers. [[c:The horizontal line]] you placed was a linear boundary in that feature space.

Putting $k$ in place of every inner product, so that $f(x) = \sum_i \alpha_i y_i\, k(x_i, x) + b$, trains a linear SVM in the feature space without building a single mapped point. This is the **kernel trick**.

It matters when the feature space is huge. For the RBF kernel, which you will use below, it has infinitely many coordinates.

A kernel is not the feature map. It takes **two** inputs and returns **one** number.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
Take two points in the plane, $a = ${vec(c.ex.a)}$ and $b = ${vec(c.ex.b)}$, and the kernel $k(a, b) = \langle a, b\rangle^2$.

Show that it equals an inner product of mapped points, for the feature map $\phi(x) = (x_1^2,\ \sqrt2\,x_1 x_2,\ x_2^2)$.`,
      lines: [
        c => md`The kernel, computed directly: $\langle a, b\rangle = ${c.ex.a[0]} \cdot ${c.ex.b[0]} + ${c.ex.a[1]} \cdot ${c.ex.b[1]} = ${c.ex.ab}$, so $k(a, b) = ${c.ex.ab}^2 = ${c.ex.k}$.`,
        c => md`The long way. Map $a$: $\phi(a) = (${c.ex.a[0] ** 2},\ ${c.ex.a[0] * c.ex.a[1]}\sqrt2,\ ${c.ex.a[1] ** 2})$.`,
        c => md`Map $b$: $\phi(b) = (${c.ex.b[0] ** 2},\ ${c.ex.b[0] * c.ex.b[1]}\sqrt2,\ ${c.ex.b[1] ** 2})$.`,
        c => md`Inner product in the feature space: $${c.ex.a[0] ** 2} \cdot ${c.ex.b[0] ** 2} + ${c.ex.a[0] * c.ex.a[1]}\sqrt2 \cdot ${c.ex.b[0] * c.ex.b[1]}\sqrt2 + ${c.ex.a[1] ** 2} \cdot ${c.ex.b[1] ** 2} = ${fmt(c.ex.terms[0], 0)} + ${fmt(c.ex.terms[1], 0)} + ${fmt(c.ex.terms[2], 0)} = ${fmt(c.ex.viaPhi, 0)}$.`,
        c => md`Both routes give ${c.ex.k}. The first used two multiplications and a square. The second built two vectors in a three-dimensional feature space first.`,
      ],
      ask: md`Why does it matter that the kernel gives the same number as the long way?`,
      options: [
        { text: 'The SVM needs the mapped points only inside inner products, so the kernel can stand in for the whole feature space, however large', correct: true, why: md`Training and prediction in the dual touch the inputs only through inner products. A kernel supplies those at the cost of a small computation in the original space, even when the feature space has millions of coordinates, or infinitely many.` },
        { text: 'It shows that the kernel is the feature map', misconception: 'kernel-is-feature-map', why: md`The feature map $\phi$ takes one point and returns a vector. The kernel takes two points and returns a number: the inner product of their images.` },
        { text: 'It shows that the mapped points are close to the original points', why: md`The mapped points live in a different space with a different number of coordinates. Nothing here compares them with the originals.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'w-from-multipliers', support: true,
      title: 'Weights from multipliers',
      body: c => md`
In the dual view the weight vector of a linear SVM is a weighted sum of training points:

$$w = \sum_i \alpha_i\, y_i\, x_i$$

A fitted SVM has two support vectors: $x_1 = ${vec(c.d.X[1])}$ with label $y_1 = -1$ and $x_2 = ${vec(c.d.X[2])}$ with label $y_2 = +1$. Both have multiplier $\alpha = ${fmt(c.d.alphas[1], 2)}$. Every other training point has $\alpha = 0$.

Compute $w$.`,
      rows: ['$w$'],
      cols: ['first entry', 'second entry'],
      cells: c => [c.d.w.map(v => ({ value: Math.round(v * 1e6) / 1e6, tol: 0.005 }))],
      hints: [c => md`$w = ${fmt(c.d.alphas[1], 2)} \cdot (-1) \cdot ${vec(c.d.X[1])} + ${fmt(c.d.alphas[2], 2)} \cdot (+1) \cdot ${vec(c.d.X[2])}$.`],
      feedback: {
        right: c => md`$w = ${fmt(c.d.alphas[2], 2)} \cdot ${vec(c.d.X[2])} - ${fmt(c.d.alphas[1], 2)} \cdot ${vec(c.d.X[1])} = ${vec(c.d.w.map(v => fmt(v, 1)))}$. The points with $\alpha = 0$ contribute nothing, which is the dual way of saying that only support vectors matter.`,
        wrong: c => md`Each support vector enters with its multiplier and its label as a sign: $+${fmt(c.d.alphas[2], 2)} \cdot ${vec(c.d.X[2])}$ and $-${fmt(c.d.alphas[1], 2)} \cdot ${vec(c.d.X[1])}$. Add them entry by entry.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'kernel-of-the-lift',
      title: 'A kernel value',
      body: c => md`
The feature map $\phi(x) = (x, x^2)$ on single numbers has the kernel $k(x, x') = x x' + (x x')^2$.

What is $k(${c.p1.x}, ${c.p1.z})$?`,
      answer: c => ({ value: c.p1.k, tol: 0.01 }),
      hints: [c => md`$x x' = ${c.p1.x * c.p1.z}$. Add its square.`],
      feedback: {
        right: c => md`$${c.p1.x * c.p1.z} + ${c.p1.x * c.p1.z}^2 = ${c.p1.k}$. The long way agrees: $\phi(${c.p1.x}) = (${c.p1.x}, ${c.p1.x ** 2})$ and $\phi(${c.p1.z}) = (${c.p1.z}, ${c.p1.z ** 2})$ have inner product $${c.p1.x * c.p1.z} + ${c.p1.x ** 2 * c.p1.z ** 2} = ${c.p1.viaPhi}$.`,
        wrong: c => md`Put $x = ${c.p1.x}$ and $x' = ${c.p1.z}$ into $x x' + (x x')^2$: the product is ${c.p1.x * c.p1.z}, and its square is ${(c.p1.x * c.p1.z) ** 2}.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'kernel-decision',
      title: 'Classifying with a kernel',
      body: c => md`
A kernel SVM classifies a new point $x$ by the sign of

$$f(x) = \sum_i \alpha_i\, y_i\, k(x_i, x) + b$$

It has three support vectors and $b = ${c.dec.b}$. The table gives each support vector's multiplier, its label, and its kernel value with the new point. Fill in each term of the sum, then $f(x)$.`,
      rows: ['support vector 1', 'support vector 2', 'support vector 3', '$f(x)$: the three terms plus $b$'],
      cols: ['$\\alpha_i$', '$y_i$', '$k(x_i, x)$', '$\\alpha_i\\, y_i\\, k(x_i, x)$'],
      cells: c => [
        ...c.dec.alpha.map((a, i) => [{ value: a, given: true, digits: 1 }, { value: c.dec.y[i], given: true, text: c.dec.y[i] > 0 ? '+1' : '−1' }, { value: c.dec.k[i], given: true, digits: 1 }, { value: c.dec.terms[i], tol: 0.006 }]),
        [null, null, null, { value: c.dec.f, tol: 0.006 }],
      ],
      hints: [md`Multiply across each row, keeping the sign of the label.`, c => md`The three terms add up to ${fmt(c.dec.sum, 1)}. Then add $b = ${c.dec.b}$.`],
      feedback: {
        right: c => md`The terms are ${c.dec.terms.map(v => fmt(v, 1)).join(', ')}, which add to ${fmt(c.dec.sum, 1)}, and $f(x) = ${fmt(c.dec.sum, 1)} + (${c.dec.b}) = ${fmt(c.dec.f, 1)}$: class $-1$. The new point is most similar to the first support vector, a positive one, but the sum over all support vectors and the offset decide. Nowhere did you need the coordinates of $x$ or a weight vector: kernel values were enough.`,
        wrong: c => md`First row: $${c.dec.alpha[0]} \cdot (+1) \cdot ${c.dec.k[0]} = ${fmt(c.dec.terms[0], 1)}$. The third support vector has label $-1$, so its term is negative. Add the three terms and then $b = ${c.dec.b}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'rbf-value',
      title: 'An RBF kernel value',
      body: c => md`
The **RBF kernel** with **width** $\ell$ is

$$k(a, b) = \exp\!\Bigl(-\frac{\|a - b\|^2}{2\ell^2}\Bigr)$$

Its value is a similarity: 1 for identical inputs, falling towards 0 as the distance grows past $\ell$.

Compute it for $a = ${vec(c.rb.a)}$, $b = ${vec(c.rb.b)}$ and $\ell = ${c.rb.ell}$.`,
      answer: c => ({ value: c.rb.k, tol: 0.006 }),
      digits: 3,
      hints: [c => md`$\|a - b\|^2 = (${c.rb.a[0]} - ${c.rb.b[0]})^2 + (${c.rb.a[1]} - ${c.rb.b[1]})^2$.`, c => md`The squared distance is ${c.rb.d2} and $2\ell^2 = ${2 * c.rb.ell ** 2}$, so the exponent is $-${fmt(c.rb.d2 / (2 * c.rb.ell ** 2), 1)}$.`],
      feedback: {
        right: c => md`$\|a - b\|^2 = ${c.rb.d2}$ and $2\ell^2 = ${2 * c.rb.ell ** 2}$, so $k = e^{-${fmt(c.rb.d2 / (2 * c.rb.ell ** 2), 1)}} = ${fmt(c.rb.k, 3)}$: at this width the two points count as fairly similar. With $\ell = ${c.rb.narrow}$ the same pair gets $${fmt(c.rb.kNarrow, 2)}$, practically zero. A narrow kernel treats all but the closest points as strangers.`,
        wrong: c => md`The squared distance is $${(c.rb.a[0] - c.rb.b[0]) ** 2} + ${(c.rb.a[1] - c.rb.b[1]) ** 2} = ${c.rb.d2}$. Divide by $2\ell^2 = ${2 * c.rb.ell ** 2}$, change the sign and take the exponential.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'rbf-width',
      title: 'Choosing the width',
      body: c => md`
Parts now have two measured deviations. Sound parts lie near the target in the middle, faulty parts all around it: ${c.train.X.length} simulated parts. No straight line separates them.

The figure shows an SVM with an RBF kernel (and $C = ${c.C}$). The shading is its decision for every position in the plane. The readout also scores it on ${c.test.X.length} new simulated parts that were not used for fitting.

Choose the kernel width that does best on the **new** parts.`,
      widget: c => rbfFigure(c),
      check: (c, w) => (w.ell === c.best.ell ? true : { ok: false, msg: `At this width the classifier is right on ${pct(w.testAcc)} of the new parts. Another width does better.` }),
      solution: c => ({ ell: c.best.ell }),
      hints: [md`Read the accuracy on new parts for each width, not the accuracy on the training parts.`],
      feedback: {
        right: c => md`
$\ell = ${c.best.ell}$ is right on ${pct(c.best.testAcc)} of the new parts, with one smooth region around the sound group.

At $\ell = ${c.rbf[0].ell}$ every training part is similar only to itself. The classifier puts a small island around each sound part, gets ${pct(c.rbf[0].trainAcc)} of the training parts right and only ${pct(c.rbf[0].testAcc)} of the new ones: it has **memorised** the training set. At $\ell = ${c.rbf[3].ell}$ all parts look alike to the kernel, and with this $C$ the boundary cannot bend enough: ${pct(c.rbf[3].testAcc)} on new parts.

The width is a setting to choose on held-out data, never by training accuracy.`,
        wrong: md`Step through the widths and compare the accuracy on new parts.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'what-a-kernel-is',
      title: 'What a kernel is',
      body: md`An SVM is trained with the RBF kernel $k$. Which statement is right?`,
      options: [
        { text: 'k(a, b) is the inner product of the images of a and b in a feature space, and it is computed without ever forming those images', correct: true, why: md`That is the definition of a kernel and the whole point of using one. For the RBF kernel the images have infinitely many coordinates, so they could not be formed anyway.` },
        { text: 'k turns each training point into a vector of new features, and a linear SVM is then trained on those vectors', misconception: 'kernel-is-feature-map', why: md`That describes a feature map $\phi$. The kernel never produces feature vectors: it takes two points and returns one number.` },
        { text: 'The boundary of the trained SVM is a straight line in the plane of the original measurements', why: md`The boundary is a hyperplane in the feature space. Seen in the original measurements it is curved, which is why a kernel was used.` },
        { text: 'The narrower the kernel, the better the classifier, because the training accuracy rises', misconception: 'narrow-kernel-better', why: md`A very narrow RBF kernel memorises the training points and fails on new ones. Training accuracy is the wrong yardstick.` },
      ],
      hints: [md`How many inputs does a kernel take, and what does it return?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'document-kernel',
      title: 'A kernel on documents',
      body: c => md`
Kernel methods need only a kernel value for every pair of inputs, so the inputs need not be vectors. For two texts, one simple kernel adds up, over all words, the number of times the word occurs in the first text times the number of times it occurs in the second.

Text A: "${c.docs.A}". Text B: "${c.docs.B}".

What is $k(A, B)$?`,
      answer: c => ({ value: c.docs.k, tol: 0.01 }),
      hints: [c => md`Count each of ${c.words.join(', ')} in both texts.`, c => md`The counts are $${vec(c.docs.cA)}$ for A and $${vec(c.docs.cB)}$ for B, in the order ${c.words.join(', ')}.`],
      feedback: {
        right: c => md`
The word counts are $${vec(c.docs.cA)}$ for A and $${vec(c.docs.cB)}$ for B (${c.words.join(', ')}), and $k(A, B) = ${c.docs.cA.map((v, i) => `${v} \\cdot ${c.docs.cB[i]}`).join(' + ')} = ${c.docs.k}$.

This kernel is the inner product of the two count vectors, so its feature map sends a text to a vector with one coordinate per word of the language. You never wrote that vector out: you only looked at the words the two texts contain. With such a kernel an SVM can classify texts, sequences or graphs, because the dual asks for nothing but kernel values between pairs.`,
        wrong: c => md`For each word multiply its count in A by its count in B, then add: red $${c.docs.cA[0]} \cdot ${c.docs.cB[0]}$, blue $${c.docs.cA[1]} \cdot ${c.docs.cB[1]}$, green $${c.docs.cA[2]} \cdot ${c.docs.cB[2]}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-kernels',
      title: 'From memory',
      body: md`Without looking back: what does the dual view say about the weight vector of an SVM, what is a kernel, and why does replacing inner products with a kernel give curved boundaries? What goes wrong with an RBF kernel that is too narrow?`,
      model: md`
In the dual view the weight vector is a weighted sum of training points, $w = \sum_i \alpha_i y_i x_i$, with non-zero multipliers only for support vectors, and both training and prediction use the inputs only through inner products $\langle x_i, x_j\rangle$.

A kernel $k(x, x')$ returns the inner product of the images of two inputs under a feature map, $\langle\phi(x), \phi(x')\rangle$, without building the images. Replacing every inner product by $k$ trains a linear SVM in the feature space, whose flat boundary there is a curved boundary in the original inputs: $f(x) = \sum_i \alpha_i y_i k(x_i, x) + b$.

The RBF kernel measures similarity that decays with distance at a rate set by its width. Too narrow, and every training point is similar only to itself: the classifier memorises the training set and fails on new points.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **feature map** $\phi$ can make classes linearly separable: a linear rule in the features is a curved rule in the inputs.
- **Dual view**: $w = \sum_i \alpha_i y_i x_i$, with $\alpha_i > 0$ only for support vectors. Inputs enter training and prediction only through inner products.
- A **kernel** $k(x, x') = \langle\phi(x), \phi(x')\rangle$ supplies those inner products without building $\phi$. It is not the feature map: two inputs in, one number out.
- The kernel SVM classifies by the sign of $\sum_i \alpha_i y_i k(x_i, x) + b$.
- The **RBF kernel** is a similarity with a width. Too narrow memorises the training points; too wide cannot bend. Choose the width on held-out data.

This closes the track: linear algebra, calculus, probability and optimisation, put to work in regression, PCA, mixtures and classification.`,
    },
  ],
};
