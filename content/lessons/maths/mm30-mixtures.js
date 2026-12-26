import { md, fmt, pct, num } from '../../../app/runtime/md.js';

// One figure for the whole lesson: two weighted bell curves, their sum, the data as
// dots under the axis, and a point to drag. The stacked bar over the point is the
// mixture density there, split into the part each component contributes.
const mixFigure = (m, x0) => ({
  type: 'fnplot',
  params: {
    height: 340,
    yTicks: m.ticks,
    handles: [{ id: 'pt', axis: 'xy', value: [x0, 0], label: 'length of the fish', clampX: m.x, clampY: [0, 0], snap: 0.25 }],
    view: s => {
      const x = s.pt[0], a = m.a(x), b = m.b(x), rA = a / (a + b);
      return {
        x: m.x, y: [m.lane, m.ymax], xLabel: 'length (cm)', yLabel: 'density',
        curves: [
          { fn: t => m.a(t) + m.b(t), color: 2, width: 5, opacity: 0.5 },
          { fn: m.a, color: 0 },
          { fn: m.b, color: 1, dash: true },
        ],
        legend: [
          { label: m.labels[0], color: 0, kind: 'line' },
          { label: m.labels[1], color: 1, kind: 'line', dash: true },
          { label: 'mixture (their sum)', color: 2, kind: 'line' },
        ],
        dotplots: m.data ? [{ values: m.data, base: m.lane, height: -m.lane * 0.92, bins: 48, color: 'var(--muted)' }] : [],
        segments: [
          { x1: x, y1: 0, x2: x, y2: a, color: 0, width: 7 },
          { x1: x, y1: a, x2: x, y2: a + b, color: 1, width: 7 },
        ],
        readout: md`Fish of **${num(x, 2)} cm**. Bar pieces: ${m.names[0]} ${num(a, 4)}, ${m.names[1]} ${num(b, 4)}, together ${num(a + b, 4)}. Share of the bar: ${m.names[0]} **${pct(rA)}**, ${m.names[1]} **${pct(1 - rA)}**.`,
        out: { x, rA, rB: 1 - rA },
      };
    },
  },
});

export default {
  id: 'mm30-mixtures',
  title: 'Gaussian mixtures and responsibilities',
  track: 'maths',
  minutes: 14,
  question: 'A measurement could have come from either of two overlapping groups. How probable is each group as its origin?',
  summary: 'Write a density as a weighted sum of Gaussians, and compute the responsibility of each component for a point as a posterior probability.',
  prereqs: ['f02-conditional', 'f04-continuous'],
  sources: [{ book: 'mml', chapter: 11, section: '11.1' }, { book: 'mml', chapter: 11, section: '11.2' }],
  misconceptions: {
    'responsibility-is-weight': 'Confusing the responsibility of a component for one point with its mixture weight',
    'nearest-mean-wins': 'Assigning a point to the component with the nearest mean, ignoring weights and spreads',
  },

  setup({ E }) {
    const N = (m, s) => E.dist.normal(m, s);
    const model = (w, mu, sd) => {
      const dA = N(mu[0], sd[0]), dB = N(mu[1], sd[1]);
      return { w, mu, sd, a: x => w[0] * dA.pdf(x), b: x => w[1] * dB.pdf(x), nA: x => dA.pdf(x), nB: x => dB.pdf(x) };
    };
    const resp = (m, x) => m.a(x) / (m.a(x) + m.b(x));
    const r4 = v => Math.round(v * 1e4) / 1e4;

    // The lake: a common species and a rarer, longer one.
    const lake = model([0.75, 0.25], [20, 28], [2, 2]);
    const rng = new E.RNG('mm30-catch');
    const n = 40, origin = [], lengths = [];
    for (let i = 0; i < n; i++) {
      const k = rng.uniform() < lake.w[0] ? 0 : 1;
      origin.push(k);
      lengths.push(Math.round(rng.normal(lake.mu[k], lake.sd[k]) * 10) / 10);
    }
    Object.assign(lake, { x: [12, 36], lane: -0.05, ymax: 0.17, ticks: [0, 0.05, 0.1, 0.15], data: lengths, labels: ['0.75 × common bell', '0.25 × rare bell'], names: ['common', 'rare'] });

    const mid = (lake.mu[0] + lake.mu[1]) / 2;
    const rMid = resp(lake, mid);
    // Where both species are equally responsible, and the nearest position the point can snap to.
    const xEq = mid + (lake.sd[0] ** 2 * Math.log(lake.w[0] / lake.w[1])) / (lake.mu[1] - lake.mu[0]);
    const xEqSnap = Math.round(xEq / 0.25) * 0.25;
    const x0 = 18;

    // Soft and hard assignment on the simulated catch, where the origin is known.
    const rRare = lengths.map(x => 1 - resp(lake, x));
    const softRare = E.summary.sum(rRare);
    const hardRare = rRare.filter(r => r > 0.5).length;
    const trueRare = origin.filter(k => k === 1).length;
    const mislabelled = rRare.filter((r, i) => (r > 0.5 ? 1 : 0) !== origin[i]).length;

    // Worked example.
    const ex = 25;
    const exN = [lake.nA(ex), lake.nB(ex)], exW = [lake.a(ex), lake.b(ex)];
    const exSum = exW[0] + exW[1], exR = [exW[0] / exSum, exW[1] / exSum];
    const exEqualWeights = exN[1] / (exN[0] + exN[1]);

    // Supported practice: the two pieces are given, rounded; the answer uses the rounded values.
    const p1x = 23.5;
    const p1 = [r4(lake.a(p1x)), r4(lake.b(p1x))];
    const p1R = p1[0] / (p1[0] + p1[1]);

    // Table: three components.
    const t3 = { w: [0.5, 0.3, 0.2], dens: [0.02, 0.10, 0.05] };
    t3.prod = t3.w.map((w, k) => w * t3.dens[k]);
    t3.sum = E.summary.sum(t3.prod);
    t3.r = t3.prod.map(v => v / t3.sum);

    // A second lake: the rare species varies much more in length.
    const wide = model([0.5, 0.5], [20, 24], [1.5, 5]);
    Object.assign(wide, { x: [6, 42], lane: -0.012, ymax: 0.19, ticks: [0, 0.05, 0.1, 0.15], data: null, labels: ['0.5 × narrow bell', '0.5 × wide bell'], names: ['narrow', 'wide'] });
    const wideStart = 24, wideSol = 14;
    const wideAtNarrowMean = 1 - resp(wide, wide.mu[0]);

    // Soft count.
    const five = [0.02, 0.10, 0.50, 0.90, 0.98];
    const fiveSum = E.summary.sum(five);

    // Transfer: a rare signal on a common background.
    const det = { w: [0.9, 0.1], ratio: 6 };
    det.r = (det.w[1] * det.ratio) / (det.w[1] * det.ratio + det.w[0]);

    return {
      lake, n, lengths, origin, mid, rMid, xEq, xEqSnap, x0, resp,
      softRare, hardRare, trueRare, mislabelled,
      ex, exN, exW, exSum, exR, exEqualWeights, p1x, p1, p1R, t3,
      wide, wideStart, wideSol, wideAtNarrowMean, five, fiveSum, det,
    };
  },

  claims: [
    c => Math.abs(c.rMid - 0.75) < 1e-12,
    c => c.xEq > c.mid + 0.4 && Math.abs(c.resp(c.lake, c.xEq) - 0.5) < 1e-9,
    c => Math.abs(c.resp(c.lake, c.xEqSnap) - 0.5) < 0.04 && Math.abs(c.resp(c.lake, c.x0) - 0.5) > 0.04,
    c => Math.abs(c.resp(c.lake, c.xEqSnap - 0.25) - 0.5) > 0.04 && Math.abs(c.resp(c.lake, c.xEqSnap + 0.25) - 0.5) > 0.04,
    c => Math.abs(c.exR[0] + c.exR[1] - 1) < 1e-12 && c.exR[1] > 0.6 && c.exR[1] < c.exEqualWeights - 0.1,
    c => c.p1R > 0.85 && c.p1R < 0.93 && Math.abs(c.p1R - c.resp(c.lake, c.p1x)) < 0.005,
    c => Math.abs(c.t3.sum - 0.05) < 1e-12 && Math.abs(c.t3.r[0] - 0.2) < 1e-12 && Math.abs(c.t3.r[1] - 0.6) < 1e-12 && Math.abs(c.t3.r[2] - 0.2) < 1e-12,
    c => 1 - c.resp(c.wide, c.wideSol) >= 0.9 && c.wideSol < c.wide.mu[0] && c.wideAtNarrowMean < 0.25,
    c => !(c.wideStart < c.wide.mu[0]),
    c => Math.abs(c.fiveSum - 2.5) < 1e-12,
    c => Math.abs(c.det.r - 0.4) < 1e-12,
    c => c.mislabelled >= 1 && c.mislabelled <= 6 && c.trueRare >= 6,
    c => Math.abs(c.softRare - c.trueRare) < 3,
    c => c.lengths.every(x => x > 12 && x < 36),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two species, one net',
      body: c => md`
A lake holds two species of fish that look alike. From earlier surveys you have a model of adult lengths:

- the **common** species makes up ${pct(c.lake.w[0])} of the fish, with lengths that follow a normal distribution with mean ${c.lake.mu[0]} cm and standard deviation ${c.lake.sd[0]} cm
- the **rare** species makes up ${pct(c.lake.w[1])}, with mean ${c.lake.mu[1]} cm and the same standard deviation of ${c.lake.sd[1]} cm.

The two ranges overlap. You net a fish and can measure only its length. Which species is it?`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Exactly in the middle',
      body: c => md`
The fish measures **${c.mid} cm**: exactly midway between the two means of ${c.lake.mu[0]} cm (common species, ${pct(c.lake.w[0])} of the fish) and ${c.lake.mu[1]} cm (rare species, ${pct(c.lake.w[1])}). Both species have the same spread.

How probable is it that this fish belongs to the common species?`,
      options: c => [
        { text: '50%: it is equally far from both means', misconception: 'base-rate-neglect', why: md`Equal distance makes a ${c.mid} cm fish equally *typical* of either species. It does not make the species equally *probable*, because there are three common fish in the lake for every rare one.` },
        { text: pct(c.rMid), correct: true, why: md`At the midpoint the length says nothing either way, so the probability stays where it was before measuring: the share of the common species in the lake.` },
        { text: 'Nearly 100%: the common species dominates the lake', why: md`The common species is ahead, but only by its 3 to 1 share. A ${c.mid} cm fish is unusually long for the common species, and exactly as unusual for the rare one.` },
      ],
      reveal: c => md`The answer is ${pct(c.rMid)}. The next figure shows where that number comes from, and where the 50% point really lies.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Find the point of equal claim',
      body: c => md`
Each species has a bell curve, drawn **scaled by its share** of the lake. Their sum is the density of lengths for the whole lake. The dots under the axis are ${c.n} simulated fish from this model.

Drag the point along the axis. The bar above it is the lake's density at that length, split into the piece from each species. Each piece's share of the bar is the probability that a fish of that length belongs to that species.`,
      widget: c => mixFigure(c.lake, c.x0),
      goal: 'Move the point to the length at which both species have an equal share of the bar (50% each, to within 4 points).',
      done: (c, w) => Math.abs(w.rA - 0.5) <= 0.04,
      solution: c => ({ pt: [c.xEqSnap, 0] }),
      feedback: {
        right: (c, w) => md`
At ${num(w.x, 2)} cm the two scaled curves cross, so the bar splits evenly. That is to the right of the midpoint, ${c.mid} cm: the rare species needs a length that favours it before it catches up with a species three times as common.

At ${c.mid} cm itself the two *unscaled* bell curves are equally high, and the split is just the shares of the lake, ${pct(c.rMid)} to ${pct(1 - c.rMid)}.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A mixture of Gaussians',
      body: c => md`
A **Gaussian mixture** is a density built as a weighted sum of bell curves. Write $N_k(x)$ for the normal density of component $k$, with its own mean $\mu_k$ and standard deviation $\sigma_k$. With two components:

$$\qc{p(x)} = \qa{\pi_1 N_1(x)} + \qb{\pi_2 N_2(x)}$$

The **mixture weights** $\pi_k$ are positive and add up to 1, so that $\qc{p(x)}$ is again a density with total area 1.

In the figure, [[a:the scaled curve of the common species]] is $\pi_1 N_1(x)$ with $\pi_1 = ${c.lake.w[0]}$, [[b:the scaled curve of the rare species]] is $\pi_2 N_2(x)$ with $\pi_2 = ${c.lake.w[1]}$, and [[c:the mixture]] is their sum: at every length, the height of the bar.

One bell curve has one hump. A mixture can have several humps, a long tail or a shoulder, which is why it is used for data that come from more than one group.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Responsibility',
      body: c => md`
Read the model as a recipe for one fish. First its component is drawn: $k = 1$ with probability $\pi_1$, $k = 2$ with probability $\pi_2$. Then its length is drawn from $N_k$. You observe the length and never the component, which makes the component a **latent variable**.

Bayes' rule turns the recipe around. The **responsibility** of component $k$ for a point $x$ is the posterior probability that $x$ came from it:

$$r_k(x) = \frac{\pi_k N_k(x)}{\qc{p(x)}}$$

- $\pi_k$ is the prior: how common the component is
- $N_k(x)$ is the likelihood: how typical $x$ is of it
- $\qc{p(x)}$, the whole bar, makes the responsibilities of all components add up to 1.

A responsibility is a **soft assignment**: a probability about the point's origin, given this model. A **hard assignment** hands each point wholly to its most responsible component and discards the doubt. In the simulated catch, where the origin is known, hard assignment puts ${c.mislabelled} of the ${c.n} fish in the wrong species.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
A fish measures **${c.ex} cm**. The common species has weight ${c.lake.w[0]}, mean ${c.lake.mu[0]} and standard deviation ${c.lake.sd[0]}; the rare species has weight ${c.lake.w[1]}, mean ${c.lake.mu[1]} and standard deviation ${c.lake.sd[1]}.

Find the responsibility of each species for this fish.`,
      lines: [
        c => md`Heights of the two bell curves at ${c.ex}: $N_1(${c.ex}) = ${fmt(c.exN[0], 4)}$ and $N_2(${c.ex}) = ${fmt(c.exN[1], 4)}$. The fish is far more typical of the rare species.`,
        c => md`Scale each by its weight: $${c.lake.w[0]} \times ${fmt(c.exN[0], 4)} = ${fmt(c.exW[0], 4)}$ and $${c.lake.w[1]} \times ${fmt(c.exN[1], 4)} = ${fmt(c.exW[1], 4)}$.`,
        c => md`Add them to get the mixture density: $p(${c.ex}) = ${fmt(c.exW[0], 4)} + ${fmt(c.exW[1], 4)} = ${fmt(c.exSum, 4)}$.`,
        c => md`Divide each piece by the sum: $r_1 = ${fmt(c.exR[0], 2)}$ for the common species and $r_2 = ${fmt(c.exR[1], 2)}$ for the rare one. They add up to 1.`,
        c => md`With equal weights the rare species would have had responsibility ${fmt(c.exEqualWeights, 2)}. Its smaller share of the lake pulls that down to ${fmt(c.exR[1], 2)}.`,
      ],
      ask: md`Why is each bell height multiplied by its weight before dividing by the sum?`,
      options: c => [
        { text: 'The weight is the prior probability of the component, and Bayes\' rule needs prior times likelihood', correct: true, why: md`The bell height says how typical the length is of a species. The weight says how many fish of that species there are to be typical. The posterior needs both.` },
        { text: 'It makes each bell curve have area 1', why: md`Each bell curve already has area 1. After scaling, the curve of component $k$ has area $\pi_k$, and only the sum has area 1.` },
        { text: 'It only matters for drawing: the responsibilities would be the same without the weights', misconception: 'base-rate-neglect', why: md`Without the weights the rare species would get ${fmt(c.exEqualWeights, 2)} instead of ${fmt(c.exR[1], 2)}. Dropping the weights means ignoring how common each species is.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'responsibility-from-pieces', support: true,
      title: 'From the two pieces',
      body: c => md`
The responsibility of a component for a point is its piece, weight times bell height, divided by the sum of all the pieces:

$$r_1(x) = \frac{\pi_1 N_1(x)}{\pi_1 N_1(x) + \pi_2 N_2(x)}$$

For a fish of ${c.p1x} cm the pieces are $\pi_1 N_1 = ${fmt(c.p1[0], 4)}$ for the common species and $\pi_2 N_2 = ${fmt(c.p1[1], 4)}$ for the rare species.

What is the responsibility of the **common** species for this fish?`,
      answer: c => ({ value: c.p1R, tol: 0.01 }),
      digits: 2,
      hints: [c => md`Divide ${fmt(c.p1[0], 4)} by the sum ${fmt(c.p1[0], 4)} + ${fmt(c.p1[1], 4)}.`],
      feedback: {
        right: c => md`$${fmt(c.p1[0], 4)} / ${fmt(c.p1[0] + c.p1[1], 4)} = ${fmt(c.p1R, 2)}$. The rare species keeps the remaining ${fmt(1 - c.p1R, 2)}: unlikely, and not ruled out.`,
        wrong: c => md`The denominator is the sum of both pieces, ${fmt(c.p1[0] + c.p1[1], 4)}, not the other piece alone. The answer is ${fmt(c.p1[0], 4)} divided by that sum.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'three-component-responsibilities',
      title: 'Three components',
      body: c => md`
A mixture has three Gaussian components with weights ${c.t3.w.join(', ')}. At one point $x$ their bell curves have heights ${c.t3.dens.map(v => fmt(v, 2)).join(', ')}.

Fill in each component's piece of the mixture density at $x$, and its responsibility for $x$.`,
      rows: ['component 1', 'component 2', 'component 3'],
      cols: ['weight', 'bell height', 'weight × height', 'responsibility'],
      cells: c => c.t3.w.map((w, k) => [{ value: w, given: true, digits: 1 }, { value: c.t3.dens[k], given: true, digits: 2 },{ value: c.t3.prod[k], tol: 0.0006 }, { value: c.t3.r[k], tol: 0.006 }]),
      hints: [md`Multiply across each row first. Then add the three products: that sum is the mixture density at $x$.`, c => md`The products add up to ${fmt(c.t3.sum, 2)}. Divide each product by it.`],
      feedback: {
        right: c => md`The pieces are ${c.t3.prod.map(v => fmt(v, 3)).join(', ')}, which add to ${fmt(c.t3.sum, 2)}, so the responsibilities are ${c.t3.r.map(v => fmt(v, 1)).join(', ')}. Component 1 has the largest weight and component 2 wins anyway, because $x$ is five times as typical of it.`,
        wrong: c => md`Each piece is weight times height, for example $${c.t3.w[0]} \times ${fmt(c.t3.dens[0], 2)} = ${fmt(c.t3.prod[0], 3)}$. The responsibilities are the pieces divided by their total and must add up to 1.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'wide-component-claims-tails',
      title: 'Unequal spreads',
      body: c => md`
In another lake the two species are equally common. One has lengths with mean ${c.wide.mu[0]} cm and standard deviation ${c.wide.sd[0]} cm (narrow). The other has mean ${c.wide.mu[1]} cm and standard deviation ${c.wide.sd[1]} cm (wide).

Place the point at a length **below ${c.wide.mu[0]} cm**, the mean of the narrow species, at which the **wide** species nevertheless has responsibility of at least 90%.`,
      widget: c => mixFigure(c.wide, c.wideStart),
      check: (c, w) => {
        if (!(w.x < c.wide.mu[0])) return { ok: false, msg: `The point must lie below ${c.wide.mu[0]} cm.` };
        if (w.rB < 0.9) return { ok: false, msg: `Here the wide species has responsibility ${pct(w.rB)}. Look for a length at which the narrow curve has all but vanished.` };
        return true;
      },
      solution: c => ({ pt: [c.wideSol, 0] }),
      hints: [md`Responsibility compares the heights of the two scaled curves at the point, not the distances to the two means.`, md`Move left until the narrow curve has dropped to almost nothing. The wide curve is still there.`],
      feedback: {
        right: (c, w) => md`
At ${num(w.x, 2)} cm the nearer mean is the narrow species' ${c.wide.mu[0]} cm, yet the wide species has responsibility ${pct(w.rB)}. A length that far out is next to impossible for the narrow species and ordinary for the wide one.

So the wide component claims **both** tails, and the narrow one only a window around its mean (at ${c.wide.mu[0]} cm the wide species is down to ${pct(c.wideAtNarrowMean)}). Responsibility is not "nearest mean wins".`,
        wrong: md`Compare the two scaled curves, not the distances to the means.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'soft-count',
      title: 'Counting with responsibilities',
      body: c => md`
A two-component mixture gives five points these responsibilities for component 2: ${c.five.map(v => fmt(v, 2)).join(', ')}.

Under the model, what is the **expected number** of these five points that came from component 2?`,
      answer: c => ({ value: c.fiveSum, tol: 0.01 }),
      hints: [md`Each responsibility is the probability that its point came from component 2. An expected count is the sum of such probabilities.`],
      feedback: {
        right: c => md`The responsibilities add up to ${fmt(c.fiveSum, 1)}. Hard assignment would have to count the third point as wholly in or wholly out and report 2 or 3. The soft count keeps what the model knows: one point is a coin toss, and the near-certain ones are not quite certain.`,
        wrong: c => md`Add the five responsibilities. Each one is a probability, so their sum is the expected number of points from component 2. Do not round them to 0 or 1 first.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'meaning-of-a-responsibility',
      title: 'What the number says',
      body: md`
A shop models the length of customer visits as a mixture of two Gaussian components, "browsing" and "buying". For one visit of 14 minutes, the fitted model gives the buying component a responsibility of 0.62.

What does the 0.62 say?`,
      options: [
        { text: 'Given the fitted model, a 14-minute visit has probability 0.62 of having come from the buying component', correct: true, why: md`A responsibility is a posterior probability about the origin of one point, computed from the model's weights and bell curves. Change the model and the number changes with it.` },
        { text: 'This visit belongs to the buying component', misconception: 'hard-vs-soft-assignment', why: md`That is a hard assignment. The model leaves a probability of 0.38 that the visit came from the browsing component, and the responsibility records that doubt.` },
        { text: '62% of all visits come from the buying component', misconception: 'responsibility-is-weight', why: md`That would be the mixture weight of the component: a statement about all visits before looking at any. A responsibility is about one visit, after seeing its length.` },
      ],
      hints: [md`Which of prior, likelihood and posterior is a responsibility?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'rare-signal',
      title: 'A rare signal',
      body: c => md`
A detector records pulse heights. Its fitted mixture has two Gaussian components: background with weight ${c.det.w[0]} and signal with weight ${c.det.w[1]}.

At the height of one recorded pulse, the signal bell curve is **${c.det.ratio} times as high** as the background bell curve.

What is the responsibility of the signal component for this pulse?`,
      answer: c => ({ value: c.det.r, tol: 0.01 }),
      hints: [c => md`Only the ratio of the bell heights matters. Call the background height 1 and the signal height ${c.det.ratio}.`, c => md`The pieces are $${c.det.w[0]} \times 1$ and $${c.det.w[1]} \times ${c.det.ratio}$.`],
      feedback: {
        right: c => md`The pieces are $${c.det.w[0]} \times 1 = ${c.det.w[0]}$ and $${c.det.w[1]} \times ${c.det.ratio} = ${fmt(c.det.w[1] * c.det.ratio, 1)}$, so the responsibility of signal is $${fmt(c.det.w[1] * c.det.ratio, 1)} / ${fmt(c.det.w[1] * c.det.ratio + c.det.w[0], 1)} = ${fmt(c.det.r, 1)}$. The pulse is six times as typical of signal and is still more probably background, because background is nine times as common. A rule that looked at the bell heights alone would call it signal.`,
        wrong: c => md`Set the background height to 1 and the signal height to ${c.det.ratio}. Weight each ($${c.det.w[0]} \times 1$ and $${c.det.w[1]} \times ${c.det.ratio}$), then divide the signal piece by the sum of the two.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-mixtures',
      title: 'From memory',
      body: md`Without looking back: what is a Gaussian mixture, and what is the responsibility of a component for a point? Say how it is computed and how it differs from a hard assignment.`,
      model: md`
A Gaussian mixture is a density that is a weighted sum of Gaussian densities, $p(x) = \sum_k \pi_k N_k(x)$, with weights that are positive and add up to 1. It describes data in which each point comes from one of several components, and which one is not observed.

The responsibility of component $k$ for a point $x$ is the posterior probability that $x$ came from it: $r_k(x) = \pi_k N_k(x) / p(x)$, prior times likelihood divided by the sum over all components. Responsibilities add up to 1 across components. They are soft: a probability given the model, not a label. A hard assignment gives the point wholly to the most responsible component.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **Gaussian mixture** is a weighted sum of bell curves, $p(x) = \sum_k \pi_k N_k(x)$, with weights $\pi_k$ that add up to 1.
- Which component a point came from is a **latent variable**: part of the model, never observed.
- The **responsibility** $r_k(x) = \pi_k N_k(x) / p(x)$ is Bayes' rule: the weight is the prior, the bell height the likelihood.
- Responsibilities depend on weights and spreads as well as on distance to the means, and they are soft: probabilities given the model, not labels.
- Adding responsibilities over points gives the expected number of points from a component.

Next: the weights, means and spreads were given here. The EM algorithm estimates them from the data, using responsibilities at every round.`,
    },
  ],
};
