import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const t = x => String(tidy(x));
const par = x => (x < 0 ? `(${t(x)})` : t(x));

export default {
  id: 'mm19-backpropagation',
  title: 'Backpropagation and automatic differentiation',
  track: 'maths',
  minutes: 15,
  question: 'A model can have millions of parameters and one loss. How can the slope of the loss with respect to every parameter be computed without rerunning the model once per parameter?',
  summary: 'Break a computation into a graph of simple operations, run a forward pass for the values and a reverse pass for the derivatives, and explain why the reverse pass delivers every partial derivative of one output for about the cost of one more evaluation.',
  prereqs: ['mm16-derivatives-taylor', 'mm17-gradients', 'mm18-jacobians'],
  sources: [{ book: 'mml', chapter: 5, section: '5.6' }],
  misconceptions: {
    'paths-multiply': 'Multiplying the contributions of separate paths through a graph where they add',
    'backprop-overwrite': 'Keeping only one path\'s contribution when a value is used more than once',
    'backprop-cost-per-parameter': 'Thinking the cost of backpropagation grows with the number of parameters like nudging each one in turn',
    'reverse-mode-any-output': 'Thinking one reverse pass differentiates every output at once',
  },

  setup({ E }) {
    const ad = E.ml.ad;
    // One unit with squared error: p = w x, s = p + b, r = s - y, L = r^2.
    const unit = ({ x, w, b, y }) => {
      const X = ad.value(x, 'x'), W = ad.value(w, 'w'), B = ad.value(b, 'b'), Y = ad.value(y, 'y');
      const p = ad.mul(W, X), s = ad.add(p, B), r = ad.sub(s, Y), L = ad.pow(r, 2);
      ad.backward(L);
      const loss = (x1, w1, b1, y1) => (w1 * x1 + b1 - y1) ** 2;
      const e = 1e-5;
      return {
        v: { x, w, b, y, p: p.value, s: s.value, r: r.value, L: L.value },
        g: { x: X.grad, w: W.grad, b: B.grad, y: Y.grad, p: p.grad, s: s.grad, r: r.grad, L: L.grad },
        nodes: ad.trace(L).length, edges: ad.trace(L).reduce((n, nd) => n + nd.inputs.length, 0),
        check: { w: (loss(x, w + e, b, y) - loss(x, w - e, b, y)) / (2 * e), x: (loss(x + e, w, b, y) - loss(x - e, w, b, y)) / (2 * e), b: (loss(x, w, b + e, y) - loss(x, w, b - e, y)) / (2 * e), y: (loss(x, w, b, y + e) - loss(x, w, b, y - e)) / (2 * e) },
      };
    };
    const g1 = unit({ x: 2, w: 3, b: 1, y: 5 });
    const g2 = unit({ x: 3, w: 2, b: -1, y: 2 });

    // Hook: the slope with respect to w by nudging.
    const nudge = 0.01;
    const lossNudged = tidy((((g1.v.w + nudge) * g1.v.x + g1.v.b - g1.v.y)) ** 2);
    const slopeNudged = tidy((lossNudged - g1.v.L) / nudge);
    const nWeights = 1000000;

    // The figure: one line of text per step of the two passes.
    const { v, g } = g1;
    const fwd = [
      { name: 'p', text: `$p = w \\times x = ${t(v.w)} \\times ${t(v.x)} = ${t(v.p)}$` },
      { name: 's', text: `$s = p + b = ${t(v.p)} + ${t(v.b)} = ${t(v.s)}$` },
      { name: 'r', text: `$r = s - y = ${t(v.s)} - ${t(v.y)} = ${t(v.r)}$` },
      { name: 'L', text: `$L = r^2 = ${t(v.L)}$` },
    ];
    const rev = [
      { at: 'L', text: `start with $\\partial L/\\partial L = 1$. At $L = r^2$ the local slope is $2r = ${t(2 * v.r)}$, so $\\partial L/\\partial r = ${t(g.r)}$`, got: [['r', g.r]] },
      { at: 'r', text: `at $r = s - y$ the local slopes are $1$ (for $s$) and $-1$ (for $y$), so $\\partial L/\\partial s = ${t(g.r)} \\times 1 = ${t(g.s)}$ and $\\partial L/\\partial y = ${t(g.r)} \\times (-1) = ${t(g.y)}$`, got: [['s', g.s], ['y', g.y]] },
      { at: 's', text: `at $s = p + b$ both local slopes are $1$, so $\\partial L/\\partial p = ${t(g.p)}$ and $\\partial L/\\partial b = ${t(g.b)}$`, got: [['p', g.p], ['b', g.b]] },
      { at: 'p', text: `at $p = w \\times x$ the local slopes are $x = ${t(v.x)}$ (for $w$) and $w = ${t(v.w)}$ (for $x$), so $\\partial L/\\partial w = ${t(g.p)} \\times ${t(v.x)} = ${t(g.w)}$ and $\\partial L/\\partial x = ${t(g.p)} \\times ${t(v.w)} = ${t(g.x)}$`, got: [['w', g.w], ['x', g.x]] },
    ];
    const nSteps = fwd.length + rev.length;

    // Worked example: a value used twice. f = (a b + a)^2.
    const exA = 2, exB = 3;
    const A = ad.value(exA, 'a'), B = ad.value(exB, 'b');
    const U = ad.mul(A, B), V = ad.add(U, A), Fo = ad.pow(V, 2);
    ad.backward(Fo);
    const fx = (a, b) => (a * b + a) ** 2;
    const ex = {
      a: exA, b: exB, u: U.value, v: V.value, f: Fo.value, dv: V.grad, du: U.grad, da: A.grad, db: B.grad,
      viaSum: V.grad * 1, viaProduct: U.grad * exB,
      daNum: (fx(exA + 1e-5, exB) - fx(exA - 1e-5, exB)) / 2e-5, dbNum: (fx(exA, exB + 1e-5) - fx(exA, exB - 1e-5)) / 2e-5,
    };

    // Practice: another value used twice. q = (x + y) x.
    const qx = 2, qy = 3;
    const QX = ad.value(qx, 'x'), QY = ad.value(qy, 'y');
    const QU = ad.add(QX, QY), QQ = ad.mul(QU, QX);
    ad.backward(QQ);
    const q = { x: qx, y: qy, u: QU.value, q: QQ.value, du: QU.grad, dx: QX.grad, dy: QY.grad, direct: QU.value, viaU: QU.grad * 1 };

    // Transfer: passes needed for a full Jacobian.
    const sim = { nIn: 3, nOut: 5000 }, net = { nIn: 2000, nOut: 1 };

    return { g1, g2, nudge, lossNudged, slopeNudged, nWeights, fwd, rev, nSteps, ex, q, sim, net };
  },

  claims: [
    c => c.g1.v.p === 6 && c.g1.v.s === 7 && c.g1.v.r === 2 && c.g1.v.L === 4,
    c => c.g1.g.L === 1 && c.g1.g.r === 4 && c.g1.g.s === 4 && c.g1.g.p === 4 && c.g1.g.b === 4 && c.g1.g.y === -4 && c.g1.g.w === 8 && c.g1.g.x === 12,
    c => ['w', 'x', 'b', 'y'].every(k => Math.abs(c.g1.check[k] - c.g1.g[k]) < 1e-5),
    c => c.g1.nodes === 8 && c.g1.edges === 7 && c.nSteps === 8,
    c => c.lossNudged === 4.0804 && c.slopeNudged === 8.04,
    c => c.g2.v.p === 6 && c.g2.v.s === 5 && c.g2.v.r === 3 && c.g2.v.L === 9,
    c => c.g2.g.r === 6 && c.g2.g.s === 6 && c.g2.g.b === 6 && c.g2.g.w === 18 && c.g2.g.x === 12,
    c => ['w', 'x', 'b', 'y'].every(k => Math.abs(c.g2.check[k] - c.g2.g[k]) < 1e-5),
    c => c.ex.u === 6 && c.ex.v === 8 && c.ex.f === 64 && c.ex.dv === 16 && c.ex.du === 16 && c.ex.da === 64 && c.ex.db === 32,
    c => c.ex.viaSum + c.ex.viaProduct === c.ex.da && c.ex.viaSum === 16 && c.ex.viaProduct === 48,
    c => Math.abs(c.ex.daNum - 64) < 1e-4 && Math.abs(c.ex.dbNum - 32) < 1e-4,
    c => c.q.u === 5 && c.q.q === 10 && c.q.du === 2 && c.q.dx === 7 && c.q.dy === 2 && c.q.direct + c.q.viaU === c.q.dx,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One slope per parameter',
      body: c => md`
A tiny model predicts $s = w \times x + b$ and is scored by the squared error $L = (s - y)^2$.

With input $x = ${t(c.g1.v.x)}$, weight $w = ${t(c.g1.v.w)}$, offset $b = ${t(c.g1.v.b)}$ and target $y = ${t(c.g1.v.y)}$, the loss is $L = ${t(c.g1.v.L)}$.

To improve the model you need the slope of $L$ with respect to each parameter. The blunt way: nudge $w$ to ${t(c.g1.v.w + c.nudge)}, recompute, and find $L = ${t(c.lossNudged)}$, a slope of about ${t(c.slopeNudged)}. Then start again for $b$.

That is one extra run of the whole computation **per parameter**. A model with ${c.nWeights.toLocaleString('en-US')} weights would need ${c.nWeights.toLocaleString('en-US')} extra runs for a single set of slopes.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How much work is really needed?',
      body: c => md`
A model has ${c.nWeights.toLocaleString('en-US')} weights and one loss. Nudging each weight in turn costs ${c.nWeights.toLocaleString('en-US')} extra runs of the model to get every slope of the loss.

With the best method, roughly how much work does the full set of slopes take, measured in runs of the model?`,
      options: [
        { text: 'About two: one run to compute the loss, and one more pass of similar cost for all the slopes', correct: true, why: md`One pass forwards computes the values, one pass backwards computes every slope. The cost does not grow with the number of weights beyond the cost of the model itself.` },
        { text: 'About a million: each weight needs its own pass, though each pass can be made a little cheaper', misconception: 'backprop-cost-per-parameter', why: md`That is the cost of nudging. The slopes share almost all of their arithmetic, and a single backward pass can reuse it for every weight.` },
        { text: 'About a thousand: clever grouping can save a lot, but not everything', misconception: 'backprop-cost-per-parameter', why: md`The saving is far larger. One backward pass, costing about as much as one run, gives every slope.` },
      ],
      reveal: md`Next you will carry out both passes on the tiny model, one operation at a time.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Forwards for values, backwards for slopes',
      body: c => md`
The diagram splits the computation of $L$ into single operations. An arrow means "is used to compute".

Step through it. The first ${c.fwd.length} steps go **forwards** and compute each value from the ones before it. The next ${c.rev.length} go **backwards** from $L$ and compute, for each quantity, the slope of $L$ with respect to it.

Count how many times each operation is visited.`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: 'w -> p; x -> p; p -> s; b -> s; s -> r; y -> r; r -> L',
          pos: { w: [0, 0.25], x: [0, 0.8], p: [0.26, 0.52], b: [0.26, 0], s: [0.52, 0.52], y: [0.52, 0], r: [0.77, 0.52], L: [1, 0.52] },
          mode: 'view', height: 250,
          labels: { p: '= w × x', s: '= p + b', r: '= s − y', L: '= r²' },
          controls: [{ id: 'k', label: 'step', type: 'stepper', min: 0, max: c.nSteps, value: 0, interval: 1400 }],
          readout: s => {
            const k = s.k, nf = c.fwd.length, v = c.g1.v;
            const lines = [`Inputs: $x = ${t(v.x)}$, $w = ${t(v.w)}$, $b = ${t(v.b)}$, $y = ${t(v.y)}$.`];
            if (k === 0) lines.push('Press the step button to begin the forward pass.');
            if (k >= 1) lines.push(`**Forward pass, values so far:** ${c.fwd.slice(0, Math.min(k, nf)).map(f => `$${f.name} = ${t(v[f.name])}$`).join(', ')}.`);
            if (k > nf) lines.push(`**Reverse pass, slopes of $L$ so far:** ${c.rev.slice(0, k - nf).flatMap(r => r.got).map(([n, d]) => `$\\partial L/\\partial ${n} = ${t(d)}$`).join(', ')}.`);
            if (k >= 1 && k <= nf) lines.push(`**This step (forward):** ${c.fwd[k - 1].text}.`);
            if (k > nf) lines.push(`**This step (backward):** ${c.rev[k - nf - 1].text}.`);
            return lines.join('\n\n');
          },
        },
      }),
      goal: 'Step through the whole forward pass and then the whole reverse pass, until the slope of L with respect to w appears.',
      done: (c, w) => w.k >= c.nSteps,
      solution: c => ({ k: c.nSteps }),
      feedback: {
        right: c => md`
The reverse pass ended with $\partial L/\partial w = ${t(c.g1.g.w)}$ (nudging gave about ${t(c.slopeNudged)}), and on the way it also produced the slopes for $x$, $b$ and $y$.

Each of the ${c.fwd.length} operations was visited **once going forwards and once going backwards**. Nothing was recomputed per parameter: the slopes for $w$ and $x$ both reused $\partial L/\partial p = ${t(c.g1.g.p)}$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Computation graph and forward pass',
      body: c => md`
A **computation graph** writes a function as a sequence of elementary operations (add, multiply, square, ...), each a node whose incoming arrows are its inputs.

The **forward pass** visits the nodes in order and stores each value. It also makes every [[b:local derivative]] available: the slope of one node with respect to one of its own inputs, which is a one-line formula.

- for $p = w \times x$: $\qb{\partial p/\partial w} = x$ and $\qb{\partial p/\partial x} = w$
- for $s = p + b$: both are $1$
- for $L = r^2$: $\qb{\partial L/\partial r} = 2r$

These need the stored values ($x$, $w$, $r$), which is why the forward pass comes first.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The reverse pass',
      body: md`
The **reverse pass** walks the graph backwards from the output. It starts with $\partial L/\partial L = 1$, and at each node hands the [[a:slope of the output with respect to that node]] back to the node's inputs, scaled by the [[b:local derivative]]. This is the chain rule, applied one arrow at a time:

$$\frac{\partial L}{\partial u} = \sum_{v \text{ uses } u} \qa{\frac{\partial L}{\partial v}}\;\qb{\frac{\partial v}{\partial u}}$$

Along an arrow the slopes **multiply**. When $u$ feeds several nodes, their contributions **add**.

Every arrow is used once in each pass, so the reverse pass costs about as much as the forward pass, however many inputs there are. It yields the derivative of **one output** with respect to **every** node. This is **reverse-mode automatic differentiation**; applied to the loss of a neural network it is called **backpropagation**.

**Forward mode** runs the chain rule in the other direction: one pass gives the derivative of **every output** with respect to **one input**.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a value used twice',
      body: c => md`
Compute both partial derivatives of $f(a, b) = (a \times b + a)^2$ at $a = ${c.ex.a}$, $b = ${c.ex.b}$.

As a graph: $u = a \times b$, then $v = u + a$, then $f = v^2$. Note that $a$ feeds two nodes, $u$ and $v$.`,
      lines: [
        c => md`Forward pass: $u = ${c.ex.a} \times ${c.ex.b} = ${c.ex.u}$, $v = ${c.ex.u} + ${c.ex.a} = ${c.ex.v}$, $f = ${c.ex.v}^2 = ${c.ex.f}$.`,
        c => md`Reverse pass, at $f = v^2$: the local slope is $2v$, so $\partial f/\partial v = ${c.ex.dv}$.`,
        c => md`At $v = u + a$: both local slopes are 1. So $\partial f/\partial u = ${c.ex.du}$, and $a$ receives a first contribution of ${c.ex.viaSum}.`,
        c => md`At $u = a \times b$: the local slopes are $b = ${c.ex.b}$ (for $a$) and $a = ${c.ex.a}$ (for $b$). So $a$ receives a second contribution of $${c.ex.du} \times ${c.ex.b} = ${c.ex.viaProduct}$, and $\partial f/\partial b = ${c.ex.du} \times ${c.ex.a} = ${c.ex.db}$.`,
        c => md`Totals: $\partial f/\partial a = ${c.ex.viaSum} + ${c.ex.viaProduct} = ${c.ex.da}$ and $\partial f/\partial b = ${c.ex.db}$.`,
      ],
      ask: md`Why are the two contributions to $\partial f/\partial a$ **added**?`,
      options: c => [
        { text: md`A small change of $a$ reaches $f$ along two routes, directly through $v$ and through $u$, and the total change of $f$ is the sum of the changes arriving by each route`, correct: true, why: md`To first order the effects of separate routes superpose. Along one route the slopes multiply; across routes they add. Check: $f = a^2(b + 1)^2$, so $\partial f/\partial a = 2a(b + 1)^2 = ${c.ex.da}$.` },
        { text: md`They should be multiplied, as everywhere in the chain rule`, misconception: 'paths-multiply', why: md`Multiplication belongs to consecutive arrows on one route. $${c.ex.viaSum} \times ${c.ex.viaProduct}$ is far from the true slope ${c.ex.da}.` },
        { text: md`Only the later contribution, ${c.ex.viaProduct}, counts; adding the first is a convention`, misconception: 'backprop-overwrite', why: md`Dropping the direct route through $v = u + a$ would give ${c.ex.viaProduct}, but the true slope is ${c.ex.da}. Every arrow leaving $a$ carries part of its influence.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'forward-pass-values', support: true,
      title: 'Forward pass',
      body: c => md`
A model computes, in this order,

$$p = w \times x, \qquad s = p + b, \qquad r = s - y, \qquad L = r^2$$

Run the forward pass for $x = ${t(c.g2.v.x)}$, $w = ${t(c.g2.v.w)}$, $b = ${t(c.g2.v.b)}$, $y = ${t(c.g2.v.y)}$: fill in each value from the ones above it.`,
      rows: [md`$p = w \times x$`, md`$s = p + b$`, md`$r = s - y$`, md`$L = r^2$`],
      cols: ['value'],
      cells: c => ['p', 's', 'r', 'L'].map(k => [{ value: c.g2.v[k] }]),
      hints: [c => md`$p = ${t(c.g2.v.w)} \times ${t(c.g2.v.x)}$. Then add $b = ${t(c.g2.v.b)}$ to get $s$.`],
      feedback: {
        right: c => md`$p = ${t(c.g2.v.p)}$, $s = ${t(c.g2.v.s)}$, $r = ${t(c.g2.v.r)}$, $L = ${t(c.g2.v.L)}$. Each line used only values already computed. These stored values are what the reverse pass needs for its local derivatives.`,
        wrong: c => md`Work down the list: $p = ${t(c.g2.v.w)} \times ${t(c.g2.v.x)} = ${t(c.g2.v.p)}$, then $s = ${t(c.g2.v.p)} + ${par(c.g2.v.b)}$, then subtract $y = ${t(c.g2.v.y)}$, then square.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'reverse-pass-derivatives',
      title: 'Reverse pass',
      body: c => md`
A model computes $p = w \times x$, $s = p + b$, $r = s - y$, $L = r^2$.

For $x = ${t(c.g2.v.x)}$, $w = ${t(c.g2.v.w)}$, $b = ${t(c.g2.v.b)}$, $y = ${t(c.g2.v.y)}$ the forward pass gave $p = ${t(c.g2.v.p)}$, $s = ${t(c.g2.v.s)}$, $r = ${t(c.g2.v.r)}$, $L = ${t(c.g2.v.L)}$.

Run the reverse pass: fill in the slope of $L$ with respect to each quantity, working from the top row down.`,
      rows: [md`$\partial L/\partial r$`, md`$\partial L/\partial s$`, md`$\partial L/\partial b$`, md`$\partial L/\partial w$`, md`$\partial L/\partial x$`],
      cols: ['value'],
      cells: c => ['r', 's', 'b', 'w', 'x'].map(k => [{ value: c.g2.g[k] }]),
      hints: [
        c => md`Start at $L = r^2$: the slope is $2r$ with $r = ${t(c.g2.v.r)}$.`,
        md`Adding or subtracting passes the slope on unchanged to $s$ and $b$. At $p = w \times x$, multiply by the **other** factor.`,
      ],
      feedback: {
        right: c => md`$\partial L/\partial r = 2r = ${t(c.g2.g.r)}$. The nodes $r = s - y$ and $s = p + b$ pass it on unchanged, so $\partial L/\partial s = \partial L/\partial b = \partial L/\partial p = ${t(c.g2.g.s)}$. At $p = w \times x$: $\partial L/\partial w = ${t(c.g2.g.p)} \times x = ${t(c.g2.g.w)}$ and $\partial L/\partial x = ${t(c.g2.g.p)} \times w = ${t(c.g2.g.x)}$. One sweep, every slope.`,
        wrong: c => md`Go backwards one node at a time. $L = r^2$ gives $2r = ${t(c.g2.g.r)}$. Sums and differences have local slope 1 for $s$, $p$ and $b$. For the product $p = w \times x$ the local slope with respect to $w$ is $x = ${t(c.g2.v.x)}$, and with respect to $x$ it is $w = ${t(c.g2.v.w)}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'fan-out-sum',
      title: 'An input used twice',
      body: c => md`
A computation has two steps: $u = x + y$, then $q = u \times x$. The input $x$ is used in both.

At $x = ${c.q.x}$, $y = ${c.q.y}$ the forward pass gives $u = ${c.q.u}$ and $q = ${c.q.q}$.

What is $\partial q/\partial x$?`,
      answer: c => ({ value: c.q.dx, tol: 0.01 }),
      hints: [
        c => md`At $q = u \times x$ the local slopes are $x = ${c.q.x}$ (for $u$) and $u = ${c.q.u}$ (for $x$). So $\partial q/\partial u = ${c.q.du}$, and $x$ receives ${c.q.direct} directly.`,
        md`$x$ also feeds $u = x + y$, with local slope 1. Add what arrives by that route.`,
      ],
      feedback: {
        right: c => md`Directly through $q = u \times x$: ${c.q.direct}. Through $u = x + y$: $\partial q/\partial u \times 1 = ${c.q.viaU}$. Together $\partial q/\partial x = ${c.q.direct} + ${c.q.viaU} = ${c.q.dx}$. Check: $q = x^2 + xy$, so $\partial q/\partial x = 2x + y = ${c.q.dx}$.`,
        wrong: c => md`Two arrows leave $x$. The one into $q = u \times x$ contributes $u = ${c.q.direct}$. The one into $u = x + y$ contributes $\partial q/\partial u \times 1 = ${c.q.viaU}$. Contributions from separate routes add.`,
      },
    },
    {
      kind: 'order', phase: 'practice', id: 'backprop-recipe',
      title: 'The procedure',
      body: md`Put the steps of reverse-mode differentiation of a loss in order.`,
      items: [
        'Write the computation as a graph of elementary operations',
        'Forward pass: compute and store the value of every node, ending with the loss',
        'Set the slope of the loss with respect to itself to 1',
        'Visit the nodes in reverse order, passing each slope back to the node\'s inputs times the local derivative, and adding where routes meet',
        'Read off the slopes that have accumulated at the parameters',
      ],
      hints: [md`Local derivatives such as "the other factor" need stored values, so values come before slopes.`],
      feedback: {
        right: md`Values forwards, slopes backwards. The reverse pass can only start once the forward pass has stored the values, and a node's slope is complete only after every node that uses it has been visited.`,
        wrong: md`The reverse pass needs the stored values from the forward pass, starts from the loss with slope 1, and works back towards the inputs. Reading off the parameter slopes comes last.`,
      },
    },
    {
      kind: 'table', phase: 'transfer', id: 'forward-vs-reverse-passes',
      title: 'Which direction for which job?',
      body: c => md`
One **reverse** pass gives the derivatives of **one output** with respect to every input. One **forward-mode** pass gives the derivatives of **every output** with respect to **one input**.

Two jobs:

- a simulation with ${c.sim.nIn} inputs and ${c.sim.nOut.toLocaleString('en-US')} outputs
- the loss of a network: ${c.net.nIn.toLocaleString('en-US')} weights as inputs, ${c.net.nOut} output

For each job, how many passes does each mode need to obtain **all** partial derivatives (the full Jacobian)? Type numbers without separators.`,
      rows: ['forward mode', 'reverse mode'],
      cols: c => [`simulation: ${c.sim.nIn} in, ${c.sim.nOut} out`, `loss: ${c.net.nIn} in, ${c.net.nOut} out`],
      cells: c => [[{ value: c.sim.nIn }, { value: c.net.nIn }], [{ value: c.sim.nOut }, { value: c.net.nOut }]],
      hints: [md`Forward mode needs one pass per input. Reverse mode needs one pass per output.`],
      feedback: {
        right: c => md`Forward mode: one pass per input, so ${c.sim.nIn} and ${c.net.nIn}. Reverse mode: one pass per output, so ${c.sim.nOut} and ${c.net.nOut}. Training has a single loss and a great many parameters, which is exactly the shape that suits reverse mode. For the simulation, with few inputs and many outputs, forward mode wins.`,
        wrong: c => md`Count passes, not derivatives. A forward-mode pass handles one input (all outputs at once), so it needs as many passes as there are inputs. A reverse pass handles one output (all inputs at once), so it needs as many passes as there are outputs.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-backprop',
      title: 'From memory',
      body: md`Without looking back: what are the forward pass and the reverse pass on a computation graph, what rule does the reverse pass apply at each node, and why is it cheap for a function with many inputs and one output?`,
      model: md`
The forward pass computes and stores the value of every node, from the inputs to the output. The reverse pass starts at the output with slope 1 and walks backwards: each node passes the slope of the output with respect to itself to its inputs, multiplied by the local derivative, and a node that feeds several others adds up what it receives.

Each arrow is used once in each direction, so the reverse pass costs about as much as one evaluation and gives the derivative of the one output with respect to every input. Nudging inputs one at a time, or forward mode, would need one pass per input.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **computation graph** breaks a function into elementary operations with simple local derivatives.
- The **forward pass** computes and stores every value.
- The **reverse pass** starts from the output with slope 1 and applies the chain rule backwards: multiply along an arrow, add where routes meet.
- One reverse pass gives every partial derivative of **one output** for about the cost of one more evaluation. That is backpropagation.
- **Forward mode** gives the derivatives of every output with respect to **one input** per pass. Which is cheaper depends on whether inputs or outputs are fewer.

Next: second derivatives, which describe how a surface curves.`,
    },
  ],
};
