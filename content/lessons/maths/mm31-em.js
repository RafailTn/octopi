import { md, fmt, num } from '../../../app/runtime/md.js';

const list = (xs, d = 2) => xs.map(v => fmt(v, d)).join(', ');
const bell = (x, m, v) => Math.exp(-0.5 * (x - m) * (x - m) / v) / Math.sqrt(2 * Math.PI * v);

// One run of EM as a figure. Lower part: the weighted component curves after t
// iterations, their sum, and the data as dots under the axis. Upper strip: the
// log-likelihood after each iteration so far, on a scale shared by both runs.
const emFigure = (c, run, other) => {
  const { x: xr, ymax } = c.fig, T = run.T, span = xr[1] - xr[0];
  const lane = -0.16 * ymax, b0 = 1.2 * ymax, b1 = 1.68 * ymax, top = 1.8 * ymax;
  const tx = i => xr[0] + (0.05 + 0.86 * i / T) * span;
  const ty = ll => b0 + ((ll - c.fig.llLo) / (c.fig.llHi - c.fig.llLo)) * (b1 - b0);
  const cols = [0, 1, 3];
  return {
    type: 'fnplot',
    params: {
      height: 420,
      yTicks: c.fig.ticks,
      controls: [{ id: 't', label: 'EM round', type: 'stepper', min: 0, max: T, value: 0, interval: 550 }],
      view: s => {
        const t = s.t, p = run.history[t], ll = run.logLik[t], gain = t > 0 ? ll - run.logLik[t - 1] : null;
        const comp = k => x => p.weights[k] * bell(x, p.means[k], p.covs[k]);
        const texts = [
          { x: xr[0] + 0.02 * span, y: top - 0.07 * ymax, text: 'log-likelihood after each round' },
          { x: tx(t), y: ty(ll), text: num(ll, 1), dx: t > T * 0.75 ? -8 : 8, dy: 16, anchor: t > T * 0.75 ? 'end' : 'start' },
        ];
        const segments = [{ x1: xr[0], y1: 1.1 * ymax, x2: xr[1], y2: 1.1 * ymax, width: 1 }];
        if (other) {
          segments.push({ x1: tx(0), y1: ty(other.final), x2: tx(T), y2: ty(other.final), dash: '5 4', color: 4, opacity: 0.7 });
          texts.push({ x: tx(T), y: ty(other.final), text: `${other.name} ended at ${num(other.final, 1)}`, anchor: 'end', dy: -6 });
        }
        return {
          x: xr, y: [lane, top], xLabel: 'seed weight (mg)', yLabel: 'density',
          curves: [
            { fn: x => comp(0)(x) + comp(1)(x) + comp(2)(x), color: 2, width: 5, opacity: 0.45 },
            ...cols.map((col, k) => ({ fn: comp(k), color: col, dash: k === 1 })),
            { x: run.logLik.slice(0, t + 1).map((_, i) => tx(i)), y: run.logLik.slice(0, t + 1).map(ty), color: 4 },
          ],
          points: [
            { xs: run.logLik.slice(0, t + 1).map((_, i) => tx(i)), ys: run.logLik.slice(0, t + 1).map(ty), color: 4, r: 3 },
            { xs: p.means, ys: p.means.map((m, k) => comp(k)(m)), color: 'var(--foreground)', r: 3.5 },
          ],
          dotplots: [{ values: c.xs, base: lane, height: -lane * 0.92, bins: 64, color: 'var(--muted)' }],
          segments, texts,
          legend: [
            { label: 'the three components, each scaled by its weight', color: 0, kind: 'line' },
            { label: 'mixture (their sum)', color: 2, kind: 'line' },
            { label: 'log-likelihood', color: 4, kind: 'line' },
          ],
          readout: md`After **${t}** round${t === 1 ? '' : 's'}: means ${p.means.map(m => num(m, 2)).join(', ')}; weights ${p.weights.map(w => num(w, 2)).join(', ')}. Log-likelihood **${num(ll, 3)}**${gain === null ? '' : ` (gain ${num(gain, 3)})`}.`,
          out: { ll, gain: gain === null ? Infinity : gain },
        };
      },
    },
  };
};

export default {
  id: 'mm31-em',
  title: 'The EM algorithm',
  track: 'maths',
  minutes: 15,
  question: 'To fit a mixture you need the responsibilities, and to compute the responsibilities you need the fitted mixture. How do you get both from the data alone?',
  summary: 'Fit a Gaussian mixture by alternating an E-step and an M-step, carry out both by hand, and judge a run by its log-likelihood and its starting point.',
  prereqs: ['mm30-mixtures', 'mm26-mle-map'],
  sources: [{ book: 'mml', chapter: 11, section: '11.2' }, { book: 'mml', chapter: 11, section: '11.3' }, { book: 'mml', chapter: 11, section: '11.4' }],
  misconceptions: {
    'em-can-overshoot': 'Expecting the log-likelihood of EM to fall now and then, as the loss of gradient descent with a large step can rise',
    'higher-likelihood-is-better-fit': 'Taking the highest attainable likelihood of a mixture as the best description of the data',
    'kmeans-is-em': 'Treating k-means and EM for a Gaussian mixture as the same algorithm',
  },

  setup({ E }) {
    const ml = E.ml, sum = E.summary.sum;
    const r1 = v => Math.round(v * 10) / 10, r4 = v => Math.round(v * 1e4) / 1e4;

    // 36 simulated seed weights in three clumps.
    const rng = new E.RNG('em-d');
    const xs = [];
    for (const [m, s] of [[2, 0.7], [6, 0.7], [11, 0.8]]) for (let i = 0; i < 12; i++) xs.push(r1(rng.normal(m, s)));
    const K = 3, third = [1 / 3, 1 / 3, 1 / 3];

    const runEM = (name, init, T) => {
      const r = ml.gmmEM(xs, K, { init, steps: T });
      const stop = r.logLik.findIndex((v, i) => i > 0 && v - r.logLik[i - 1] < 0.001);
      return { name, init, T, history: r.history, logLik: r.logLik, final: r.logLik[T], stop, means: r.means, sds: r.covs.map(Math.sqrt), weights: r.weights };
    };
    const runA = runEM('start A', { weights: third, means: [4, 6.5, 9], covs: [4, 4, 4] }, 14);
    const runB = runEM('start B', { weights: third, means: [1.5, 2.5, 8.5], covs: [1, 1, 9] }, 24);
    // Does more iterating rescue start B? Run it far longer.
    const longB = ml.gmmEM(xs, K, { init: runB.init, steps: 300 }).logLik[300];
    const minGain = Math.min(...[runA, runB].flatMap(r => r.logLik.slice(1).map((v, i) => v - r.logLik[i])));

    let peak = 0;
    for (const r of [runA, runB]) for (const p of r.history) for (let i = 0; i <= 320; i++) {
      const x = -1 + i * 0.05;
      peak = Math.max(peak, sum(p.weights.map((w, k) => w * bell(x, p.means[k], p.covs[k]))));
    }
    const ymax = Math.ceil(peak * 10) / 10;
    const fig = {
      x: [-1, 15], ymax, ticks: Array.from({ length: Math.round(ymax * 10) + 1 }, (_, i) => i / 10),
      llLo: Math.min(runA.logLik[0], runB.logLik[0]) - 1, llHi: Math.max(runA.final, runB.final) + 1,
    };

    // By hand: five points, two components.
    const hx = [1, 2, 4, 6, 7];
    const h0 = { weights: [0.5, 0.5], means: [2, 6], covs: [4, 4] };
    const hE = ml.gmmEStep(hx, h0);
    const hPieces = [0, 1].map(k => h0.weights[k] * bell(hx[0], h0.means[k], h0.covs[k]));
    const hR = hE.resp.map(r => r[0]);
    const hRr = hR.map(r1);
    const hM = ml.gmmMStep(hx, hRr.map(r => [r, 1 - r]), { reg: 0 });
    const hN = sum(hRr);
    const hLL0 = hE.logLik, hLL1 = ml.gmmEStep(hx, hM).logLik;

    // Supported practice: an E-step from given pieces (rounded; answers use the rounded values).
    const e = { xs: [1.5, 2, 2.5], w: [0.6, 0.4], mu: [0, 4], sd: 1 };
    e.pieces = e.xs.map(x => [0, 1].map(k => r4(e.w[k] * bell(x, e.mu[k], e.sd * e.sd))));
    e.r = e.pieces.map(p => p[0] / (p[0] + p[1]));

    // Practice: an M-step from given responsibilities.
    const m = { xs: [0, 1, 3, 6], r: [1.0, 0.8, 0.2, 0.0] };
    const mFit = ml.gmmMStep(m.xs, m.r.map(r => [r, 1 - r]), { reg: 0 });
    m.N = [sum(m.r), m.xs.length - sum(m.r)];
    m.w = mFit.weights; m.mu = mFit.means;

    // A component collapsing onto one data point: the log-likelihood has no ceiling.
    const all = E.ml.mle.gaussian(hx);
    const tied = ml.gmmEStep(hx, { weights: [0.5, 0.5], means: [all.mu, all.mu], covs: [all.sigma ** 2, all.sigma ** 2] });
    const collapseVars = [1, 0.01, 0.0001, 0.000001];
    const collapse = collapseVars.map(v => ml.gmmEStep(hx, { weights: [0.8, 0.2], means: [all.mu, hx[4]], covs: [all.sigma ** 2, v] }).logLik);

    // Transfer: k-means against EM on the same four points.
    const km = { xs: m.xs, means: [1, 5.5], sd: 1.5 };
    km.assign = km.xs.map(x => (Math.abs(x - km.means[0]) <= Math.abs(x - km.means[1]) ? 0 : 1));
    km.members = km.xs.filter((_, i) => km.assign[i] === 0);
    km.hardMean = sum(km.members) / km.members.length;
    const softAt = sd => {
      const E1 = ml.gmmEStep(km.xs, { weights: [0.5, 0.5], means: km.means, covs: [sd * sd, sd * sd] });
      return { r: E1.resp.map(r => r[0]), mean: ml.gmmMStep(km.xs, E1.resp, { reg: 0 }).means[0] };
    };
    km.soft = softAt(km.sd);
    km.limit = softAt(0.1).mean;

    return { tied, xs, K, runA, runB, longB, minGain, fig, hx, h0, hPieces, hR, hRr, hM, hN, hLL0, hLL1, e, m, collapseVars, collapse, km };
  },

  claims: [
    c => c.tied.resp.every(([a, b]) => Math.abs(a - 0.5) < 1e-12 && a === b),
    c => c.xs.length === 36 && c.xs.every(x => x > c.fig.x[0] && x < c.fig.x[1]),
    c => c.minGain > -1e-9,                                                   // the log-likelihood never decreases
    c => c.runA.stop >= 6 && c.runA.stop <= c.runA.T && c.runB.stop >= 6 && c.runB.stop <= c.runB.T,
    c => c.runA.final - c.runA.logLik[c.runA.T - 1] < 0.001 && c.runB.final - c.runB.logLik[c.runB.T - 1] < 0.001,
    c => c.runA.final - c.runB.final > 5,                                     // start B ends clearly lower
    c => Math.abs(c.longB - c.runB.final) < 0.01,                             // and stays there
    c => c.runA.means.every((m, k) => Math.abs(m - [2, 6, 11][k]) < 0.6),     // start A: one component per clump
    c => c.runB.means[0] < 4 && c.runB.means[1] < 4 && c.runB.sds[2] > 2,     // start B: two share the left clump, one is wide
    c => c.hRr.join() === '1,0.9,0.5,0.1,0' && Math.abs(c.hN - 2.5) < 1e-12,
    c => Math.abs(c.hM.weights[0] - 0.5) < 1e-12 && Math.abs(c.hM.means[0] - 2.16) < 1e-9 && Math.abs(c.hM.means[1] - 5.84) < 1e-9,
    c => c.hLL1 > c.hLL0,
    c => c.e.r.every(r => r > 0.1 && r < 0.95) && c.e.r[0] > c.e.r[1] && c.e.r[1] > c.e.r[2],
    c => Math.abs(c.m.N[0] - 2) < 1e-12 && Math.abs(c.m.w[0] - 0.5) < 1e-12 && Math.abs(c.m.mu[0] - 0.7) < 1e-9 && Math.abs(c.m.mu[1] - 4.3) < 1e-9,
    c => c.collapse.every((v, i) => i === 0 || v > c.collapse[i - 1] + 1),
    c => c.km.members.join() === '0,1,3' && Math.abs(c.km.hardMean - 4 / 3) < 1e-12,
    c => Math.abs(c.km.soft.mean - c.km.hardMean) > 0.05 && Math.abs(c.km.limit - c.km.hardMean) < 1e-6,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Neither half is known',
      body: c => md`
A bag holds seeds of three varieties, mixed. You weigh ${c.xs.length} of them (simulated here) and want to fit a mixture of ${c.K} Gaussians: a weight, a mean and a standard deviation for each component.

- If you knew which variety each seed is, the fit would be easy: the share, the mean and the spread of each group.
- If you knew the fitted mixture, you could compute each component's responsibility for each seed.

You know neither. Each half of the problem needs the other half's answer.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Guess, then alternate',
      body: md`
Start from a poor guess of the three bell curves. Then alternate two moves:

1. with the current curves, compute the responsibilities for every seed
2. with those responsibilities as weights on the seeds, recompute each curve's mean, spread and share.

The log-likelihood measures how well the current curves fit the data. What does it do over the rounds?`,
      options: [
        { text: 'It rises or stays level at every round, and flattens out', correct: true, why: md`Each round is guaranteed not to lower the log-likelihood. The next figure lets you watch it.` },
        { text: 'It mostly rises, with a drop now and then when a round overshoots', misconception: 'em-can-overshoot', why: md`Gradient descent with too large a step can overshoot. This scheme has no step size, and a round never makes the fit worse.` },
        { text: 'It stays where it started: the new curves only repeat what the guess put in', why: md`The responsibilities come from the guess, but they are applied to the real data, and the data pull the curves towards the clumps.` },
      ],
      reveal: md`It never goes down. Whether it ends at the best possible fit is a separate question, and the answer to that one is no.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Watch it converge',
      body: c => md`
The dots under the axis are the ${c.xs.length} seed weights. The curves are the current guess: three components, all equally wide to begin with, with a small mark at each mean. The strip at the top records the log-likelihood.

Each press of ▶ runs one round: responsibilities from the current curves, then new curves from the responsibilities.`,
      widget: c => emFigure(c, c.runA, null),
      goal: 'Step forward until a round raises the log-likelihood by less than 0.001.',
      done: (c, w) => w.t >= 1 && w.gain < 0.001,
      solution: c => ({ t: c.runA.T }),
      feedback: {
        right: c => md`
The log-likelihood climbed from $${fmt(c.runA.logLik[0], 1)}$ to $${fmt(c.runA.final, 1)}$ and never fell. The gain first dropped below 0.001 at round ${c.runA.stop}.

The three components ended with one on each clump, at means ${list(c.runA.means, 1)}. Nobody told the algorithm which seed belongs where.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The same data, another start',
      body: c => md`
Same seeds, same algorithm. Only the starting guess differs: two narrow components begin close together on the left, and one wide component covers the rest.

The dashed line in the strip marks where the first run ended.`,
      widget: c => emFigure(c, c.runB, { name: 'start A', final: c.runA.final }),
      goal: 'Step forward until a round raises the log-likelihood by less than 0.001, and compare the end with the dashed line.',
      done: (c, w) => w.t >= 1 && w.gain < 0.001,
      solution: c => ({ t: c.runB.T }),
      feedback: {
        right: c => md`
Again the log-likelihood rose at every round, but it levelled off at $${fmt(c.runB.final, 1)}$, well below the $${fmt(c.runA.final, 1)}$ of the first run. Two components share the left clump and the third stretches over the other two clumps.

Further rounds do not help: after 300 rounds it is still at $${fmt(c.longB, 1)}$. From here no single round can improve the fit, even though a better fit exists.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'E-step and M-step',
      body: md`
The scheme is the **EM algorithm**. Write $r_{ik}$ for the responsibility of component $k$ for point $x_i$, and $N_k(x)$ for the bell curve of component $k$.

**E-step**: with the current weights, means and spreads, compute every responsibility.

$$r_{ik} = \frac{\pi_k N_k(x_i)}{\sum_j \pi_j N_j(x_i)}$$

**M-step**: re-estimate each component from all the points, each counted with weight $r_{ik}$. With the soft count $n_k = \sum_i r_{ik}$:

$$\begin{gathered} \pi_k = \frac{n_k}{n}, \qquad \mu_k = \frac{1}{n_k}\sum_i r_{ik}\,x_i \\ \sigma_k^2 = \frac{1}{n_k}\sum_i r_{ik}\,(x_i - \mu_k)^2 \end{gathered}$$

These are the usual share, mean and variance of a group, with every point belonging to the group by the fraction $r_{ik}$.

In the figure, one press of ▶ is one E-step followed by one M-step. The curves move because $\mu_k$, $\sigma_k$ and $\pi_k$ change, and [[e:the log-likelihood]] $\sum_i \log p(x_i)$ is computed from [[c:the mixture]] $p$ at the data points.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Why alternate, and what is guaranteed',
      body: c => md`
For a single Gaussian, maximum likelihood has a formula: setting the derivative of the log-likelihood to zero gives the sample mean and variance directly.

For a mixture, each term of the log-likelihood is the logarithm of a **sum** over components. Setting its derivative to zero gives exactly the M-step equations, but the $r_{ik}$ in them depend on all the parameters being solved for. The equations are circular, so there is no closed form. EM breaks the circle: compute the responsibilities from the current parameters, hold them fixed and solve for new parameters, repeat.

Two facts about the result:

- **The log-likelihood never decreases** from one round to the next.
- Different starts can reach different local maxima or even a saddle point. The two runs you watched ended at $${fmt(c.runA.final, 1)}$ and $${fmt(c.runB.final, 1)}$.

Compare several starts after excluding collapsed components. If both components start at the same Gaussian with equal weights, every observation splits evenly. Both updates then fit the same data and the components stay identical.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one round by hand',
      body: c => md`
Five points: $${c.hx.join(', ')}$. Two components, both with weight ${c.h0.weights[0]} and standard deviation ${Math.sqrt(c.h0.covs[0])}, and means ${c.h0.means[0]} and ${c.h0.means[1]}.

Carry out one E-step and one M-step for component 1.`,
      lines: [
        c => md`E-step for $x = ${c.hx[0]}$. The pieces $\pi_k N_k(${c.hx[0]})$ are ${fmt(c.hPieces[0], 4)} and ${fmt(c.hPieces[1], 4)}, so $r_{11} = ${fmt(c.hPieces[0], 4)} / ${fmt(c.hPieces[0] + c.hPieces[1], 4)} = ${fmt(c.hR[0], 2)}$.`,
        c => md`The same for every point gives responsibilities of component 1 of ${list(c.hR)}. Rounded to one decimal, to keep the arithmetic light: ${c.hRr.map(v => v.toFixed(1)).join(', ')}.`,
        c => md`M-step, soft count: $n_1 = ${c.hRr.map(v => v.toFixed(1)).join(' + ')} = ${fmt(c.hN, 1)}$. Weight: $\pi_1 = ${fmt(c.hN, 1)} / ${c.hx.length} = ${fmt(c.hM.weights[0], 1)}$.`,
        c => md`Mean: $\mu_1 = (${c.hRr.map((r, i) => `${r.toFixed(1)} \\cdot ${c.hx[i]}`).join(' + ')}) / ${fmt(c.hN, 1)} = ${fmt(c.hM.means[0], 2)}$.`,
        c => md`Variance: $\sigma_1^2 = \sum_i r_{i1}(x_i - ${fmt(c.hM.means[0], 2)})^2 / ${fmt(c.hN, 1)} = ${fmt(c.hM.covs[0], 2)}$, a standard deviation of ${fmt(Math.sqrt(c.hM.covs[0]), 2)}.`,
        c => md`Component 2 mirrors it, with mean ${fmt(c.hM.means[1], 2)}. With the new parameters the log-likelihood is $${fmt(c.hLL1, 2)}$, up from $${fmt(c.hLL0, 2)}$.`,
      ],
      ask: c => md`The point $x = ${c.hx[2]}$ has responsibility ${c.hRr[2]} for component 1. Why does it enter $\mu_1$ with weight ${c.hRr[2]}, rather than fully or not at all?`,
      options: c => [
        { text: 'The model gives it an even chance of having come from either component, so each component counts half of it', correct: true, why: md`The M-step treats every point as belonging to component $k$ by the fraction $r_{ik}$. Counting the point fully, or dropping it, would claim knowledge the model does not have.` },
        { text: 'Points far from a mean are down-weighted to protect the mean from outliers', why: md`The weight is a responsibility, not a distance penalty. A far point that no other component explains has responsibility near 1 and counts in full.` },
        { text: 'It should be left out: a point belongs to exactly one component', misconception: 'hard-vs-soft-assignment', why: md`That is hard assignment. EM for a mixture keeps the assignment soft, so no point is forced into one component and none is discarded.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'e-step-by-hand', support: true,
      title: 'An E-step',
      body: c => md`
The E-step gives component 1 the responsibility

$$r_{i1} = \frac{\pi_1 N_1(x_i)}{\pi_1 N_1(x_i) + \pi_2 N_2(x_i)}$$

A mixture has weights ${c.e.w[0]} and ${c.e.w[1]}, means ${c.e.mu[0]} and ${c.e.mu[1]}, and standard deviation ${c.e.sd} for both components. The table gives the two pieces for three points. Fill in the responsibility of component 1 for each.`,
      rows: c => c.e.xs.map(x => `$x = ${x}$`),
      cols: ['$\\pi_1 N_1(x)$', '$\\pi_2 N_2(x)$', '$r_{i1}$'],
      cells: c => c.e.pieces.map((p, i) => [{ value: p[0], given: true, digits: 4 }, { value: p[1], given: true, digits: 4 }, { value: c.e.r[i], tol: 0.01 }]),
      hints: [c => md`First row: ${fmt(c.e.pieces[0][0], 4)} divided by the sum ${fmt(c.e.pieces[0][0], 4)} + ${fmt(c.e.pieces[0][1], 4)}.`],
      feedback: {
        right: c => md`The responsibilities are ${list(c.e.r)}. At $x = ${c.e.xs[1]}$, halfway between the means, the two bell curves are equally high and the responsibility is just the weight, ${c.e.w[0]}.`,
        wrong: c => md`Divide the first piece by the sum of both pieces in the same row. First row: $${fmt(c.e.pieces[0][0], 4)} / ${fmt(c.e.pieces[0][0] + c.e.pieces[0][1], 4)} = ${fmt(c.e.r[0], 2)}$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'm-step-by-hand',
      title: 'An M-step',
      body: c => md`
Four points: $${c.m.xs.join(', ')}$. An E-step gave component 1 the responsibilities ${c.m.r.map(v => v.toFixed(1)).join(', ')} for them, in that order. Component 2 has the rest of each point.

Carry out the M-step: the soft count, the weight and the mean of each component.`,
      rows: ['component 1', 'component 2'],
      cols: ['soft count $n_k$', 'weight $\\pi_k$', 'mean $\\mu_k$'],
      cells: c => [0, 1].map(k => [{ value: c.m.N[k], tol: 0.01 }, { value: c.m.w[k], tol: 0.006 }, { value: c.m.mu[k], tol: 0.02 }]),
      hints: [
        c => md`The responsibilities of component 2 are ${c.m.r.map(v => (1 - v).toFixed(1)).join(', ')}.`,
        md`Soft count: add the responsibilities. Weight: soft count divided by the number of points. Mean: add responsibility times $x$ over the points, then divide by the soft count.`,
      ],
      feedback: {
        right: c => md`Component 1: $n_1 = ${fmt(c.m.N[0], 1)}$, $\pi_1 = ${fmt(c.m.w[0], 1)}$, $\mu_1 = (${c.m.r.map((r, i) => `${r.toFixed(1)} \\cdot ${c.m.xs[i]}`).join(' + ')}) / ${fmt(c.m.N[0], 1)} = ${fmt(c.m.mu[0], 1)}$. Component 2: $n_2 = ${fmt(c.m.N[1], 1)}$, $\pi_2 = ${fmt(c.m.w[1], 1)}$, $\mu_2 = ${fmt(c.m.mu[1], 1)}$. Every point contributes to both means, in proportion to its responsibilities.`,
        wrong: c => md`For component 1 the soft count is $${c.m.r.map(v => v.toFixed(1)).join(' + ')} = ${fmt(c.m.N[0], 1)}$ and the mean is $(${c.m.r.map((r, i) => `${r.toFixed(1)} \\cdot ${c.m.xs[i]}`).join(' + ')}) / ${fmt(c.m.N[0], 1)}$. Divide by the soft count, not by the number of points.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'log-likelihood-fell',
      title: 'Reading a run',
      body: md`
Your own EM code for a Gaussian mixture prints these log-likelihoods after rounds 0 to 3:

−212.4, −198.7, −196.1, −197.3

What do you conclude?`,
      options: [
        { text: 'The code has a bug: a correct round of EM cannot lower the log-likelihood', correct: true, why: md`The value fell from −196.1 to −197.3. Each round of EM is guaranteed not to decrease the log-likelihood, so a drop means a mistake in the E-step, the M-step or the log-likelihood itself. This makes the printed log-likelihood a free test of the code.` },
        { text: 'EM overshot the optimum and should have stopped after round 2', misconception: 'em-can-overshoot', why: md`Overshooting belongs to methods with a step size. EM has none: each M-step maximises exactly, given the responsibilities, and cannot make the fit worse.` },
        { text: 'It has converged: small ups and downs are normal near the optimum', misconception: 'em-can-overshoot', why: md`Near convergence the gains shrink towards zero, but they stay non-negative. A fall of 1.2 is not rounding noise.` },
        { text: 'It has found the global optimum at round 2', misconception: 'em-finds-global', why: md`Nothing in a single run can show that an optimum is global, and a correct run would not have moved away from it.` },
      ],
      hints: [md`Which of the two guarantees about EM does this sequence break?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'collapsing-component',
      title: 'A runaway component',
      body: c => md`
A two-component mixture is being fitted to the five points $${c.hx.join(', ')}$. One component has its mean exactly on the point ${c.hx[4]}. Keeping everything else fixed and shrinking that component's variance gives these log-likelihoods:

${c.collapseVars.map((v, i) => `- variance $${fmt(v, 1)}$: log-likelihood $${fmt(c.collapse[i], 1)}$`).join('\n')}

What does this show?`,
      options: [
        { text: 'The likelihood of a mixture has no upper limit: a component that collapses onto one point drives it up without end, and that is not a good fit', correct: true, why: md`A bell curve of vanishing width centred on a data point has a density there that grows without bound, while the other component keeps the remaining points from costing anything extra. There is no finite global maximum in this unrestricted model. What is wanted is a good local optimum, so implementations put a floor under the variances or restart when a component collapses.` },
        { text: 'The narrow component is the best description of these data, since it has the highest likelihood', misconception: 'higher-likelihood-is-better-fit', why: md`A spike on one of five points says nothing about where the next point will fall. Here a higher likelihood is a symptom of the model's freedom, not a better description.` },
        { text: 'The rise has to stop soon: a log-likelihood cannot go above 0', misconception: 'density-is-probability', why: md`A log-probability cannot go above 0. A density can exceed 1, so its logarithm can be positive, and for a narrow enough bell curve it is. Nothing stops the rise.` },
      ],
      hints: [md`How high is a bell curve at its own mean when its standard deviation is tiny?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'symmetric-start',
      title: 'Two identical starting bells',
      body: md`Fit two Gaussian components to data with two visible groups. Initialise both with the same mean, positive variance and equal weights. What will exact EM do?`,
      options: [
        { text: 'Keep both components identical', correct: true, why: md`Each point splits its weight equally. Both M-steps use identical weighted data, so neither breaks the tie. Try distinct starting means.` },
        { text: 'Automatically send one component to each group', misconception: 'em-finds-global', why: md`The update depends on responsibilities. Neither component has an advantage at any point.` },
        { text: 'Discard a component after the first update', why: md`Both components receive positive and equal total responsibility.` },
      ],
      hints: [md`Compare the two weighted densities at any one observation.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'kmeans-step',
      title: 'The hard-assignment cousin',
      body: c => md`
The **k-means** algorithm clusters points with a simpler alternation: assign each point **wholly** to the nearest centre, then move each centre to the plain average of its points.

Four points: $${c.km.xs.join(', ')}$. The current centres are ${c.km.means[0]} and ${c.km.means[1]}.

After one round of k-means, where is the **first** centre?`,
      answer: c => ({ value: c.km.hardMean, tol: 0.01 }),
      digits: 2,
      hints: [c => md`Which points are nearer to ${c.km.means[0]} than to ${c.km.means[1]}?`, c => md`The points ${c.km.members.join(', ')} go to the first centre. Average them.`],
      feedback: {
        right: c => md`
The points ${c.km.members.join(', ')} are nearer to ${c.km.means[0]}, so the first centre moves to their average, ${fmt(c.km.hardMean, 2)}.

An EM round from the same start (equal weights, both standard deviations ${c.km.sd}) gives the point 3 a responsibility of ${fmt(c.km.soft.r[2], 2)} rather than 1, lets every point count for both components, and puts the first mean at ${fmt(c.km.soft.mean, 2)}. If the shared standard deviation is shrunk towards zero, the responsibilities turn into 0s and 1s and the EM mean tends to the k-means value. So k-means is the hard-assignment limit of EM, not the same algorithm: it has no weights, no spreads and no probabilities.`,
        wrong: c => md`Assign each point to the nearer of ${c.km.means[0]} and ${c.km.means[1]} (the point 3 is ${Math.abs(3 - c.km.means[0])} from the first and ${Math.abs(3 - c.km.means[1])} from the second), then take the plain average of the points given to the first centre.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-em',
      title: 'From memory',
      body: md`Without looking back: describe the two steps of the EM algorithm for a Gaussian mixture, and say what is and what is not guaranteed about where it ends.`,
      model: md`
The E-step computes, with the current parameters, the responsibility of every component for every point: weight times bell height, divided by the sum over components. The M-step re-estimates each component's weight, mean and variance as the share, mean and variance of all the points, each counted by its responsibility. The two steps alternate because the maximum-likelihood equations of a mixture have no closed form: the parameters depend on the responsibilities and the responsibilities on the parameters.

Each round is guaranteed not to lower the log-likelihood. EM is not guaranteed to find the best fit: it can approach a local maximum or stall at a saddle point. The likelihood itself is unbounded when a component collapses onto a single point.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A mixture has no closed-form maximum-likelihood fit: parameters and responsibilities each depend on the other.
- **E-step**: responsibilities $r_{ik}$ from the current parameters. **M-step**: weight, mean and variance of each component as responsibility-weighted share, mean and variance.
- Exact EM updates **never decrease** the log-likelihood. Check a drop larger than rounding error.
- Try several starts. Exclude collapsed fits before comparing likelihoods. A stationary point can be a saddle.
- The mixture likelihood is unbounded if a component collapses onto one point, and k-means is the hard-assignment limit of EM.

Next: a different kind of model, a classifier that separates two labelled groups with the widest possible margin.`,
    },
  ],
};
