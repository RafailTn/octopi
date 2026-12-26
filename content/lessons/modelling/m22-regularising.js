import { md, fmt } from '../../../app/runtime/md.js';

const f2 = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);   // two decimals, never "-0.00"

// Forest plot of the four slopes in one simulated sample of 20: posterior mean and 89% interval
// under the chosen prior width, with the flat-prior estimate and the true value beside each.
const slopeFigure = (c, sd0) => ({
  type: 'fnplot',
  params: {
    controls: [{ id: 'sd', label: 'prior width (SD)', options: c.widths, value: sd0 }],
    height: 300, grid: false,
    view: s => {
      const f = c.oneFits[c.widths.indexOf(s.sd)];
      return {
        x: [-1.1, 1.1], y: [0.4, 4.7], xLabel: 'slope', yCats: ['', 'x4 (true 0)', 'x3 (true 0)', 'x2 (true -0.4)', 'x1 (true 0.15)'],
        intervals: f.b.map((b, j) => ({ y: 4 - j, lo: b - c.z89 * f.se[j], hi: b + c.z89 * f.se[j], mid: b, color: 0 })),
        points: [
          { xs: c.flat1.b, ys: [3.7, 2.7, 1.7, 0.7], color: 1, r: 4, label: 'flat-prior estimate' },
          { xs: c.truth, ys: [4.3, 3.3, 2.3, 1.3], color: 2, r: 4, label: 'true value' },
        ],
        vlines: [{ x: 0, dash: true }],
        legend: [{ label: 'posterior mean and 89% interval', color: 0 }, { label: 'flat-prior estimate', color: 1, kind: 'dot' }, { label: 'true value', color: 2, kind: 'dot' }],
        readout: md`Prior Normal(0, ${s.sd}) on each slope. Posterior means: ${f.b.map(f2).join(', ')}.`,
        out: { maxAbs: c.maxAbs(f), test: f.test, train: f.train },
      };
    },
  },
});

export default {
  id: 'm22-regularising',
  title: 'Regularising priors',
  track: 'modelling',
  minutes: 13,
  question: 'A model fitted to a small sample believes its accidents. How can you make it harder to impress without knowing in advance which patterns are real?',
  summary: 'Explain how a sceptical prior shrinks coefficients, when that improves out-of-sample accuracy, why the benefit depends on prior width and sample size, and how it is the same thing as a ridge penalty.',
  prereqs: ['m21-entropy'],
  sources: [
    { book: 'sr', chapter: 7, section: '7.3' },
    { book: 'mml', chapter: 8, section: '8.2' },
    { note: '07a - Ulysses Compass - Overfitting and Regularization' },
  ],
  misconceptions: {
    'tighter-prior-always-safer': 'Thinking a narrower prior can only reduce error',
    'prior-is-hard-limit': 'Reading the width of a prior as a hard bound on the parameter',
    'prior-all-or-none': 'Thinking a prior either overrides the data or is ignored, instead of being weighed against them',
    'ridge-selects': 'Thinking a Gaussian prior or L2 penalty sets coefficients exactly to zero',
    'penalty-improves-training-fit': 'Expecting regularisation to improve the fit to the training sample',
  },

  setup({ E }) {
    const L = E.linalg, S = E.summary;
    const LOG2PI = Math.log(2 * Math.PI);
    // The simulated world from the note: y = 0.15 x1 - 0.4 x2 + noise (sd 1). x3 and x4 do nothing.
    const truth = [0.15, -0.4, 0, 0];
    const gen = (r, N) => {
      const X = [], y = [];
      for (let i = 0; i < N; i++) {
        const row = [1, r.normal(0, 1), r.normal(0, 1), r.normal(0, 1), r.normal(0, 1)];
        X.push(row); y.push(r.normal(truth[0] * row[1] + truth[1] * row[2], 1));
      }
      return { X, y };
    };
    // Gaussian model with sigma = 1 known, a flat prior on the intercept and Normal(0, sd) on each slope.
    // The posterior is exactly normal: covariance V = (X'X + prior precision)^-1, mean m = V X'y.
    const posterior = (tr, k, sd) => {
      const A = Array.from({ length: k }, () => new Array(k).fill(0)), b = new Array(k).fill(0);
      for (let i = 0; i < tr.X.length; i++) for (let a = 0; a < k; a++) {
        b[a] += tr.X[i][a] * tr.y[i];
        for (let d = 0; d < k; d++) A[a][d] += tr.X[i][a] * tr.X[i][d];
      }
      for (let a = 1; a < k; a++) A[a][a] += 1 / (sd * sd);
      const V = L.inverse(A);
      return { m: L.matvec(V, b), V, k };
    };
    // Deviance = -2 lppd. With a normal posterior the average over draws is exact:
    // each observation's predictive density is Normal(x'm, sqrt(1 + x'Vx)).
    const deviance = (post, d) => {
      let s = 0;
      for (let i = 0; i < d.X.length; i++) {
        const xi = d.X[i].slice(0, post.k), mu = L.dot(xi, post.m), v = 1 + L.dot(xi, L.matvec(post.V, xi));
        s += -0.5 * LOG2PI - 0.5 * Math.log(v) - 0.5 * (d.y[i] - mu) ** 2 / v;
      }
      return -2 * s;
    };

    // One training sample and one test sample of 20, for the close-up.
    const r1 = new E.RNG('m22-one');
    const one = { tr: gen(r1, 20), te: gen(r1, 20) };
    const widths = [10, 1, 0.5, 0.2, 0.1, 0.05, 0.02];
    const z89 = E.dist.normal(0, 1).quantile(0.945);
    const oneFits = widths.map(sd => {
      const p = posterior(one.tr, 5, sd);
      return { sd, b: p.m.slice(1), se: p.m.slice(1).map((_, j) => Math.sqrt(p.V[j + 1][j + 1])), train: deviance(p, one.tr) / 20, test: deviance(p, one.te) / 20 };
    });
    const flat1 = oneFits[0];
    const maxAbs = f => S.max(f.b.map(Math.abs));

    // Many samples: mean deviance per observation, train and test, by prior width and model size.
    const simulate = (N, reps, seed) => {
      const r = new E.RNG(seed);
      const byWidth = widths.map(() => ({ train: 0, test: 0 }));
      const byK = { flat: [1, 2, 3, 4, 5].map(() => ({ train: 0, test: 0 })), tight: [1, 2, 3, 4, 5].map(() => ({ train: 0, test: 0 })) };
      const add = (acc, p, tr, te) => { acc.train += deviance(p, tr) / N / reps; acc.test += deviance(p, te) / N / reps; };
      for (let rep = 0; rep < reps; rep++) {
        const tr = gen(r, N), te = gen(r, N);
        widths.forEach((sd, i) => add(byWidth[i], posterior(tr, 5, sd), tr, te));
        for (let k = 1; k <= 5; k++) { add(byK.flat[k - 1], posterior(tr, k, 10), tr, te); add(byK.tight[k - 1], posterior(tr, k, 0.2), tr, te); }
      }
      return { N, reps, byWidth, byK };
    };
    const sims = { 20: simulate(20, 300, 'm22-n20'), 100: simulate(100, 100, 'm22-n100') };
    const at = (N, sd) => sims[N].byWidth[widths.indexOf(sd)];
    const best = N => widths[S.argmin(sims[N].byWidth.map(v => v.test))];
    const gain = N => at(N, 10).test - at(N, best(N)).test;       // flat minus best, per observation

    // Shrinkage arithmetic for one centred predictor with sigma = 1: data precision = sum of squares of x.
    const ex = { bFlat: 0.45, sd: 0.2, prec20: 20, prec100: 100 };
    ex.priorPrec = 1 / (ex.sd * ex.sd);
    ex.b20 = ex.bFlat * ex.prec20 / (ex.prec20 + ex.priorPrec);
    ex.b100 = ex.bFlat * ex.prec100 / (ex.prec100 + ex.priorPrec);
    const pr = { bFlat: -0.3, sd: 0.1, prec: 50 };
    pr.priorPrec = 1 / (pr.sd * pr.sd);
    pr.b = pr.bFlat * pr.prec / (pr.prec + pr.priorPrec);
    pr.forgotSquare = pr.bFlat * pr.prec / (pr.prec + 1 / pr.sd);       // the slip: precision taken as 1/width

    // The same thing as a penalty: with sigma = 1 a Normal(0, tau) prior on each slope is an L2 penalty
    // lambda = 1/tau^2 on it. Check: the gradient of [sum of squared errors + lambda * sum of squared slopes]
    // vanishes at the posterior mean.
    const lamOf = sd => 1 / (sd * sd);
    const ridgeGrad = sd => {
      const p = posterior(one.tr, 5, sd), lam = lamOf(sd), g = new Array(5).fill(0);
      for (let i = 0; i < one.tr.X.length; i++) {
        const res = one.tr.y[i] - L.dot(one.tr.X[i], p.m);
        for (let a = 0; a < 5; a++) g[a] += -2 * one.tr.X[i][a] * res;
      }
      for (let a = 1; a < 5; a++) g[a] += 2 * lam * p.m[a];
      return S.max(g.map(Math.abs));
    };
    const ridgeGradMax = S.max([1, 0.2, 0.1].map(ridgeGrad));
    const tr = { lam1: 1, lam2: 100 };
    tr.sd1 = 1 / Math.sqrt(tr.lam1); tr.sd2 = 1 / Math.sqrt(tr.lam2);

    return { truth, widths, z89, one, oneFits, flat1, maxAbs, sims, at, best, gain, ex, pr, lamOf, ridgeGradMax, tr };
  },

  claims: [
    c => Math.max(Math.abs(c.flat1.b[2]), Math.abs(c.flat1.b[3])) > 0.1,                 // a spurious slope is visibly non-zero
    c => Math.abs(c.flat1.b[2]) > 0.3 && Math.abs(c.flat1.b[2] - c.flat1.b[1]) < 0.05,   // x3 (true 0) looks as large as x2 (true -0.4)
    c => c.oneFits.every((f, i) => i === 0 || c.maxAbs(f) < c.maxAbs(c.oneFits[i - 1])), // tighter prior, smaller estimates
    c => c.maxAbs(c.oneFits[0]) > 0.05 && c.maxAbs(c.oneFits[4]) > 0.05 && c.maxAbs(c.oneFits[5]) < 0.05 && c.maxAbs(c.oneFits[6]) < 0.05,
    c => Math.abs(c.oneFits[6].b[1]) < 0.1 && c.truth[1] === -0.4,
    c => Math.abs(c.ex.priorPrec - 25) < 1e-9 && Math.abs(c.ex.b20 - 0.2) < 1e-9 && Math.abs(c.ex.b100 - 0.36) < 1e-9,
    c => Math.abs(c.pr.priorPrec - 100) < 1e-9 && Math.abs(c.pr.b + 0.1) < 1e-9 && Math.abs(c.pr.forgotSquare - c.pr.b) > 0.1,
    // N = 20, five-parameter model: a Normal(0, 0.2) prior fits the sample worse and predicts better than a flat one
    c => c.at(20, 0.2).train > c.at(20, 10).train + 0.03 && c.at(20, 0.2).test < c.at(20, 10).test - 0.05,
    c => c.at(20, 0.02).train > c.at(20, 0.2).train && c.at(20, 0.05).train > c.at(20, 0.2).train,
    c => c.best(20) < 1 && c.best(20) > 0.02,                                           // the best width is in the interior
    c => c.at(20, 0.02).test > c.at(20, c.best(20)).test + 0.03,                         // too tight underfits
    c => c.at(100, 0.02).test > c.at(100, 10).test + 0.05,                               // at N = 100 it is worse than a flat prior
    c => c.gain(100) < 0.25 * c.gain(20) && c.gain(100) >= 0,                            // the benefit fades with more data
    // flat prior, N = 20: test deviance is lowest for the true 3-parameter model and worsens beyond it
    c => { const t = c.sims[20].byK.flat.map(v => v.test); return t[2] < t[0] && t[2] < t[1] && t[3] > t[2] && t[4] > t[3]; },
    c => c.sims[20].byK.flat.every((v, k, a) => k === 0 || v.train < a[k - 1].train),    // training deviance always improves
    c => { const f = c.sims[20].byK.flat, t = c.sims[20].byK.tight; return (t[4].test - t[2].test) < 0.25 * (f[4].test - f[2].test) && t[4].test - t[2].test > 0; },
    c => [20, 100].every(N => c.sims[N].byWidth.every(v => v.test > v.train)),
    c => c.at(20, 0.2).test - c.at(20, 0.2).train < c.at(20, 10).test - c.at(20, 10).train,       // the train-test gap shrinks
    c => c.sims[20].byWidth.every(v => v.train <= c.at(20, 0.02).train) && [3, 4, 5, 6].every(i => c.sims[20].byWidth[i].train > c.sims[20].byWidth[i - 1].train),
    c => c.best(100) > 0.02 && c.sims[20].reps === 300,
    // ridge: the posterior mean minimises squared error plus lambda times the squared slopes, lambda = 1 / width^2
    c => c.ridgeGradMax < 1e-8,
    c => c.tr.sd1 === 1 && Math.abs(c.tr.sd2 - 0.1) < 1e-12 && c.lamOf(0.1) > 99.99 && c.lamOf(0.1) < 100.01,
    // going from lambda 1 to 100 (width 1 to 0.1): training fit always worse; test better at N = 20, worse at N = 100
    c => [20, 100].every(N => c.at(N, 0.1).train > c.at(N, 1).train),
    c => c.at(20, 0.1).test < c.at(20, 1).test && c.at(100, 0.1).test > c.at(100, 1).test,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A model that believes everything',
      body: c => md`
To test a defence against overfitting you need a world where the truth is known. Here is one, **simulated**: an outcome depends on $x_1$ (slope 0.15) and $x_2$ (slope $-0.4$), plus noise with standard deviation 1. Two more predictors, $x_3$ and $x_4$, are measured but do **nothing**.

Draw 20 observations and fit a regression on all four predictors with flat priors, which treat every slope value as equally plausible beforehand. In one seeded sample the four estimated slopes are ${c.flat1.b.map(f2).join(', ')}.

The useless $x_3$ looks as strong as the real $x_2$. The model cannot know which is which. It has fitted the sample, noise included.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Make the model sceptical',
      body: c => md`
One defence is a **regularising prior**: a prior that says large slopes are unlikely until the data insist. For example, $\beta \sim \text{Normal}(0,\ 0.2)$ on every slope instead of a flat prior.

Repeat the experiment ${c.sims[20].reps} times: draw 20 training observations from the simulated world, fit all four predictors, and compute the deviance ($-2 \times$ log score, smaller is better) on the training data and on 20 **new** observations.

On average, what does the sceptical prior do, compared with the flat one?`,
      options: [
        { text: 'Worse deviance on the training data, better on the new data', correct: true, why: md`The prior stops the model from adapting fully to the sample, so in-sample fit suffers. What it gives up is mostly noise, so predictions improve.` },
        { text: 'Better deviance on both', misconception: 'penalty-improves-training-fit', why: md`In-sample fit does not gain from tying the model's hands. The flat-prior model is free to fit the sample as closely as the likelihood allows.` },
        { text: 'Worse deviance on both', misconception: 'shrinkage-is-bias-only', why: md`That happens when the prior is far too tight. Normal(0, 0.2) still leaves room for effects of the size present here.` },
        { text: 'Better on the training data, worse on the new data', why: md`That is the signature of *more* flexibility, not less.` },
      ],
      reveal: c => md`
Mean deviance per observation, all four predictors, 20 observations:

- flat prior: training ${fmt(c.at(20, 10).train, 2)}, new data ${fmt(c.at(20, 10).test, 2)}
- Normal(0, 0.2): training ${fmt(c.at(20, 0.2).train, 2)}, new data ${fmt(c.at(20, 0.2).test, 2)}

The sceptical model fits its own sample worse and predicts better. Next: see what the prior does to the estimates, and how much scepticism is too much.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Turn up the scepticism',
      body: md`
The same 20 simulated observations as before. Each bar is the posterior mean and 89% interval of one slope under a Normal(0, width) prior. Beside it are the flat-prior estimate and the true value. A width of 10 is as good as flat here.

Narrow the prior and watch the estimates.`,
      widget: c => slopeFigure(c, 10),
      goal: 'Tighten the prior until every posterior mean is within 0.05 of zero.',
      done: (c, w) => w.maxAbs < 0.05,
      solution: () => ({ sd: 0.02 }),
      feedback: {
        right: c => md`
A narrower prior pulls every estimate toward zero. It tames the two spurious slopes, which is what you wanted.

But the prior cannot tell real from spurious. At width 0.02 the true $-0.4$ effect of $x_2$ is estimated as ${c.oneFits[6].b[1].toFixed(3)}. The model now learns almost nothing from the data: it has gone from overfitting to **underfitting**. Somewhere in between is a useful amount of scepticism.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'How sceptical is sceptical enough?',
      body: md`
Now the average over all the simulated experiments: mean deviance per observation for the model with all four predictors, against the prior width (log scale). Smaller is better.

Try both sample sizes, and compare the shapes of the two curves.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'N', label: 'sample size', options: [20, 100], value: 20 },
            { id: 'sd', label: 'prior width (SD)', options: c.widths, value: 10 },
          ],
          xLog: true, height: 300,
          view: s => {
            const sim = c.sims[s.N], i = c.widths.indexOf(s.sd), cur = sim.byWidth[i];
            return {
              x: [0.015, 13], y: [2.6, 3.2], xLabel: 'prior width (SD of the Normal prior on each slope)', yLabel: 'deviance per observation',
              curves: [
                { x: c.widths, y: sim.byWidth.map(v => v.test), color: 0, label: 'new data' },
                { x: c.widths, y: sim.byWidth.map(v => v.train), color: 1, dash: true, label: 'training data' },
              ],
              points: [
                { xs: c.widths, ys: sim.byWidth.map(v => v.test), color: 0, r: 3 },
                { xs: c.widths, ys: sim.byWidth.map(v => v.train), color: 1, r: 3 },
                { xs: [s.sd], ys: [cur.test], color: 0, r: 7 },
              ],
              readout: md`${s.N} observations, prior Normal(0, ${s.sd}): training **${cur.train.toFixed(3)}**, new data **${cur.test.toFixed(3)}**. A flat prior gives ${sim.byWidth[0].test.toFixed(3)} on new data.`,
              out: { test: cur.test, isBest: s.sd === c.best(s.N) },
            };
          },
        },
      }),
      goal: 'With a sample size of 20, select the prior width that predicts new data best.',
      done: (c, w) => w.N === 20 && w.isBest,
      solution: c => ({ N: 20, sd: c.best(20) }),
      feedback: {
        right: c => md`
With 20 observations the best width here is ${c.best(20)}, with deviance ${fmt(c.at(20, c.best(20)).test, 2)} on new data against ${fmt(c.at(20, 10).test, 2)} for the flat prior. Narrower than that and the curve turns up again: at 0.02 it is ${fmt(c.at(20, 0.02).test, 2)}, because real effects are being shrunk away.

The training curve is no guide. From width 0.5 down it only gets worse as the prior tightens. With 100 observations both curves are flatter: the best width gains only ${fmt(c.gain(100), 3)} over a flat prior, against ${fmt(c.gain(20), 3)} with 20.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Shrinkage: a tug of war',
      body: md`
Pulling estimates toward zero with a sceptical prior is called **shrinkage**. How far an estimate moves is settled between data and prior. In the simplest case (one centred predictor, noise SD 1, prior Normal(0, width)):

$$\qa{\text{posterior mean}} = \qb{\text{flat-prior estimate}} \times w$$

$$w = \frac{\text{data precision}}{\text{data precision} + \text{prior precision}}$$

- **prior precision** $= 1/\text{width}^2$: how firmly the prior holds to zero;
- **data precision** $=$ the sum of squares of the predictor, about the sample size $N$ for a standardised one.

In the figure, each [[a:posterior mean]] sits between zero and its [[b:flat-prior estimate]]. Narrow the prior and it slides toward zero. Add data and it slides back.`,
      widget: c => slopeFigure(c, 0.2),
    },
    {
      kind: 'read', phase: 'name',
      title: 'The same thing as a penalty',
      body: md`
The log posterior is the log likelihood plus the log prior. With Gaussian noise of SD $\sigma$ and a prior $\beta_j \sim \text{Normal}(0, \tau)$ on each slope, the most probable coefficients (the **MAP** estimate, maximum a posteriori) are the ones that minimise

$$\sum_i (y_i - \mu_i)^2 \;+\; \lambda \sum_j \beta_j^2, \qquad \lambda = \frac{\sigma^2}{\tau^2}$$

The first term is the squared error on the sample. The second is an **L2 penalty**: a charge for large coefficients. Machine learning calls this **ridge regression**, and $\lambda$ the regularisation strength.

So a Gaussian prior on a coefficient and an L2 penalty on it are one idea in two vocabularies. A narrow prior is a large $\lambda$. A flat prior is $\lambda = 0$: plain least squares. The Bayesian version keeps the whole posterior, not only its peak.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: how far is one estimate pulled?',
      body: c => md`One standardised predictor, noise SD 1, $N = ${c.ex.prec20}$ observations. With a flat prior the slope estimate is ${c.ex.bFlat}. Find the posterior mean under a Normal(0, ${c.ex.sd}) prior.`,
      lines: [
        c => md`Data precision: about $N = ${c.ex.prec20}$ for a standardised predictor with noise SD 1.`,
        c => md`Prior precision: $1/\text{width}^2 = 1/${c.ex.sd}^2 = ${fmt(c.ex.priorPrec, 0)}$.`,
        c => md`Shrinkage factor: $\dfrac{${c.ex.prec20}}{${c.ex.prec20} + ${fmt(c.ex.priorPrec, 0)}} = ${fmt(c.ex.prec20 / (c.ex.prec20 + c.ex.priorPrec), 3)}$.`,
        c => md`Posterior mean: $${c.ex.bFlat} \times ${fmt(c.ex.prec20 / (c.ex.prec20 + c.ex.priorPrec), 3)} = ${fmt(c.ex.b20, 2)}$. The estimate is cut by more than half.`,
      ],
      ask: c => md`In what sense does the Normal(0, ${c.ex.sd}) prior weigh as much as ${fmt(c.ex.priorPrec, 0)} observations?`,
      options: c => [
        { text: `Its precision, ${fmt(c.ex.priorPrec, 0)}, is the amount of information about the slope that ${fmt(c.ex.priorPrec, 0)} such observations would carry, all of it pointing at zero`, correct: true, why: md`Precisions add. Each standardised observation with noise SD 1 adds about one unit, and the prior adds ${fmt(c.ex.priorPrec, 0)} units centred on zero. The posterior mean is the precision-weighted average of the two.` },
        { text: `A width of ${c.ex.sd} means the slope is not allowed to exceed ${c.ex.sd}`, misconception: 'prior-is-hard-limit', why: md`A Normal prior rules nothing out. It makes large values improbable, and enough data can still move the estimate beyond the prior's width.` },
        { text: 'The prior replaces the data whenever it is narrower than the standard error of the estimate', misconception: 'prior-all-or-none', why: md`Neither side wins outright. The data keep a weight of ${c.ex.prec20} against the prior's ${fmt(c.ex.priorPrec, 0)}, which is why the answer is ${fmt(c.ex.b20, 2)} and not 0.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'shrinkage-more-data', support: true,
      title: 'The same prior, five times the data',
      body: c => md`
For one centred predictor with noise SD 1:

$$\text{posterior mean} = \text{flat-prior estimate} \times \frac{\text{data precision}}{\text{data precision} + \text{prior precision}}$$

With $N = 20$ (data precision 20), a flat-prior estimate of ${c.ex.bFlat} and a Normal(0, ${c.ex.sd}) prior (precision $1/${c.ex.sd}^2 = ${fmt(c.ex.priorPrec, 0)}$), the posterior mean is $${c.ex.bFlat} \times 20/45 = ${fmt(c.ex.b20, 2)}$.

Now there are $N = 100$ observations, so the data precision is ${c.ex.prec100}. Same flat-prior estimate, same prior. What is the posterior mean?`,
      answer: c => ({ value: c.ex.b100, tol: 0.006 }),
      digits: 2,
      hints: [c => md`$${c.ex.bFlat} \times ${c.ex.prec100} / (${c.ex.prec100} + ${fmt(c.ex.priorPrec, 0)})$.`],
      feedback: {
        right: c => md`$${c.ex.bFlat} \times ${c.ex.prec100}/${c.ex.prec100 + c.ex.priorPrec} = ${fmt(c.ex.b100, 2)}$. The same prior now barely moves the estimate: the likelihood outweighs it. With more data there is less overfitting to prevent, and the prior steps back by itself.`,
        wrong: c => md`The factor is $${c.ex.prec100}/(${c.ex.prec100} + ${fmt(c.ex.priorPrec, 0)}) = 0.8$, so the posterior mean is ${fmt(c.ex.b100, 2)}.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'shrinkage-tight-prior',
      title: 'A tighter prior',
      body: c => md`
One standardised predictor, noise SD 1, ${c.pr.prec} observations (data precision ${c.pr.prec}). With a flat prior the slope estimate is $${c.pr.bFlat}$.

What is the posterior mean of the slope under a Normal(0, ${c.pr.sd}) prior?`,
      answer: c => ({ value: c.pr.b, tol: 0.006 }),
      digits: 2,
      hints: [md`Prior precision is one over the width squared.`, c => md`$${c.pr.bFlat} \times ${c.pr.prec} / (${c.pr.prec} + ${fmt(c.pr.priorPrec, 0)})$.`],
      feedback: {
        right: c => md`Prior precision $1/${c.pr.sd}^2 = ${fmt(c.pr.priorPrec, 0)}$, so the factor is $${c.pr.prec}/${c.pr.prec + c.pr.priorPrec}$ and the posterior mean is ${fmt(c.pr.b, 2)}: two thirds of the flat-prior estimate has been shrunk away, and the sign is kept.`,
        wrong: c => md`Prior precision is $1/${c.pr.sd}^2 = ${fmt(c.pr.priorPrec, 0)}$ (not $1/${c.pr.sd}$). The factor is $${c.pr.prec}/(${c.pr.prec} + ${fmt(c.pr.priorPrec, 0)})$, and $${c.pr.bFlat}$ times that is ${fmt(c.pr.b, 2)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'useless-predictor-cost',
      title: 'The price of a useless predictor',
      body: c => md`
In a simulated world the outcome depends on two predictors, and two further predictors do nothing. Models are fitted to 20 observations and scored on 20 new ones, many times over.

With flat priors, adding the two useless predictors to the true model raises the deviance on new data from ${fmt(c.sims[20].byK.flat[2].test, 2)} to ${fmt(c.sims[20].byK.flat[4].test, 2)} per observation.

Under a Normal(0, 0.2) prior on every slope, how much do you expect the two useless predictors to cost?`,
      options: c => [
        { text: 'Much less: the larger model is only slightly worse than the true one', correct: true, why: md`A sceptical prior keeps the spurious slopes near zero, so including them does little damage: ${fmt(c.sims[20].byK.tight[2].test, 2)} for the true model against ${fmt(c.sims[20].byK.tight[4].test, 2)} with both useless predictors. You do not have to know in advance which predictors are useless.` },
        { text: 'About the same: extra parameters always cost the same', why: md`The cost of a spurious predictor is the noise its coefficient soaks up. A prior that holds the coefficient near zero limits that: the rise is from ${fmt(c.sims[20].byK.tight[2].test, 2)} to ${fmt(c.sims[20].byK.tight[4].test, 2)} only.` },
        { text: 'Nothing at all: the prior removes the useless predictors from the model', misconception: 'ridge-selects', why: md`A Gaussian prior shrinks coefficients. It does not set any of them exactly to zero, so a small cost remains (${fmt(c.sims[20].byK.tight[2].test, 2)} against ${fmt(c.sims[20].byK.tight[4].test, 2)}).` },
      ],
      hints: [md`What does the prior do to the estimated slope of a predictor whose true slope is zero?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'too-tight-prior',
      title: 'To be safe',
      body: md`
A colleague reasons: "Scepticism reduces overfitting, so I will use Normal(0, 0.02) on every standardised slope to be safe."

The real slopes in their problem are about 0.15 and $-0.4$, and they have 20 observations. What is wrong with the plan?`,
      options: [
        { text: 'A prior that narrow rules out effects of the size that exist, so the model underfits and predicts worse', correct: true, why: c => md`In the simulation with these slopes, Normal(0, 0.02) gave deviance ${fmt(c.at(20, 0.02).test, 2)} per new observation with 20 observations, against ${fmt(c.at(20, c.best(20)).test, 2)} for the best width. With 100 observations it was ${fmt(c.at(100, 0.02).test, 2)}, worse than the flat prior's ${fmt(c.at(100, 10).test, 2)}.` },
        { text: 'Nothing: a tighter prior is always at least as safe', misconception: 'tighter-prior-always-safer', why: md`Regularisation trades one risk for another. Past some point the model stops learning regular features too.` },
        { text: 'It makes the model fit the training data too closely', why: md`The opposite. A very tight prior prevents the model from fitting the training data, which is why its training deviance is the worst of all.` },
        { text: 'Priors centred on zero bias the estimates, so they should never be used', misconception: 'shrinkage-is-bias-only', why: md`They do pull estimates toward zero, on purpose. When the width is sensible, that pull costs little for real effects and removes a lot of noise, and predictions improve.` },
      ],
      hints: [md`Compare the prior's width with the size of the effects it has to allow.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'ridge-lambda',
      title: 'In a machine-learning library',
      body: c => md`
A regression routine fits coefficients by minimising

$$\sum_i (y_i - \mu_i)^2 + \lambda \sum_j \beta_j^2$$

on standardised predictors with noise SD about 1. A colleague raises $\lambda$ from ${c.tr.lam1} to ${c.tr.lam2}.

In Bayesian terms, what did they do, and what must happen to the error on the training data?`,
      options: c => [
        { text: `Narrowed a Normal(0, width) prior on each coefficient from width ${c.tr.sd1} to ${fmt(c.tr.sd2, 1)}. Training error rises or stays the same, and whether new data are predicted better depends on how much overfitting there was to remove`, correct: true, why: md`$\lambda = \sigma^2/\text{width}^2$, so a hundred times the penalty is a tenth of the width. In the simulation of this lesson that change always worsened the training deviance. On new data it helped with 20 observations (${fmt(c.at(20, 1).test, 2)} to ${fmt(c.at(20, 0.1).test, 2)}) and hurt with 100 (${fmt(c.at(100, 1).test, 2)} to ${fmt(c.at(100, 0.1).test, 2)}).` },
        { text: `Widened the prior from width ${fmt(c.tr.sd2, 1)} to ${c.tr.sd1}, letting the coefficients grow`, misconception: 'slip', why: md`The relation is inverse: a larger penalty on big coefficients is a narrower prior around zero.` },
        { text: 'Removed the least useful predictors from the model, so training error falls', misconception: 'ridge-selects', why: md`An L2 penalty shrinks every coefficient and sets none exactly to zero. And training error cannot fall when the fit is constrained further.` },
        { text: 'Made the model better regularised, so both training and test error fall', misconception: 'penalty-improves-training-fit', why: md`The penalty buys test accuracy, when it does, by giving up training fit. Too large a penalty underfits and makes both worse.` },
      ],
      hints: [md`Write $\lambda = \sigma^2/\tau^2$ and solve for the prior SD $\tau$ with $\sigma = 1$.`, md`A stronger pull toward zero leaves the model less free to follow the sample.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-regularising',
      title: 'From memory',
      body: md`Without looking back: what is a regularising prior, what does it do to in-sample and out-of-sample fit, when does it fail, and what is it called outside Bayesian statistics?`,
      model: md`
A regularising prior is a sceptical prior, such as a narrow Normal centred on zero for each slope. It shrinks estimates toward zero, most strongly when the data are few, so the model fits its training sample worse and, when the width is sensible, predicts new data better.

It fails when it is too narrow for the effects that exist: then the model underfits. Its benefit fades as the sample grows, because the likelihood outweighs the prior. A Gaussian prior on a coefficient is the same thing as an L2 (ridge) penalty on it, with $\lambda = \sigma^2/\text{width}^2$.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **regularising prior** is sceptical of large effects. It **shrinks** estimates toward zero, most strongly when the data are few.
- It makes the fit to the training sample worse and, when its width is sensible, predictions for new data better. In the simulation with 20 observations: deviance per new observation ${fmt(c.at(20, 10).test, 2)} with a flat prior, ${fmt(c.at(20, c.best(20)).test, 2)} with the best width.
- It reduces the cost of including useless predictors, without you having to know which ones they are.
- Too tight a prior **underfits**. The width must leave room for effects of plausible size, which is one reason to standardise predictors first.
- A Normal(0, width) prior on a coefficient is an **L2 (ridge) penalty** on it, $\lambda = \sigma^2/\text{width}^2$. The benefit fades as the sample grows.

Multilevel models, later in this track, go one step further and learn the width from the data.

Next: estimating out-of-sample deviance without having new data.`,
    },
  ],
};
