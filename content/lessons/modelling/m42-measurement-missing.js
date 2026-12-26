import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm42-measurement-missing',
  title: 'Measurement error and missing data',
  track: 'modelling',
  minutes: 14,
  question: 'Every number in your table came with its own error bar, and some cells are empty. What should a model do with that?',
  summary: 'Put a noisy or missing value into a model as an unknown with its own distribution, and use a causal diagram to decide when missing rows can be handled safely.',
  prereqs: ['m45-gaussian-processes', 'c09-d-separation'],
  sources: [
    { book: 'sr', chapter: 15, section: '15.1' },
    { book: 'sr', chapter: 15, section: '15.2' },
    { note: '15 - Missing Data and Other Opportunities' },
  ],
  misconceptions: {
    'weight-by-extremeness': 'Thinking the weight a noisy measurement gets depends on how unusual its value is, not on how precisely it was measured',
    'complete-case-safe': 'Assuming that dropping incomplete rows costs only sample size',
    'mean-imputation-safe': 'Filling a missing value with a constant as if it had been observed',
    'missingness-is-amount': 'Judging missing data by how much is missing instead of by what causes it',
  },
  data: { wd: 'rethinking/WaffleDivorce', milk: 'rethinking/milk', post: 'precomputed/m42-measurement-missing' },

  setup({ data, E }) {
    const S = E.summary, wd = data.wd, post = data.post, N = wd.length;
    const col = k => wd.map(r => r[k]);
    const sdDiv = S.sd(col('Divorce'));
    const Dobs = S.standardize(col('Divorce')), M = S.standardize(col('Marriage')), A = S.standardize(col('MedianAgeMarriage'));
    const Dse = col('Divorce SE').map(v => v / sdDiv);
    const loc = col('Loc'), pop = col('Population');
    const dataErr = Math.max(...Dobs.map((v, i) => Math.abs(v - post.extra.D_obs[i])), ...Dse.map((v, i) => Math.abs(v - post.extra.D_sd[i])));
    const iMax = S.argmax(Dse), iMin = S.argmin(Dse);
    const corSePop = S.cor(Dse, pop.map(Math.log));

    // The regression that ignores the standard errors (same priors, quadratic approximation).
    const lp = E.fit.lp;
    const naive = E.fit.quap(t => {
      const sig = Math.exp(t[3]);
      let s = lp.normal(t[0], 0, 0.2) + lp.normal(t[1], 0, 0.5) + lp.normal(t[2], 0, 0.5) + lp.exponential(sig, 1) + t[3];
      for (let i = 0; i < N; i++) s += lp.normal(Dobs[i], t[0] + t[1] * A[i] + t[2] * M[i], sig);
      return s;
    }, [0, 0, 0, 0], ['a', 'bA', 'bM', 'ls']);

    // The measurement-error model, fitted with PyMC (tools/precompute/m42-measurement-missing.py).
    const sm = post.summary, me = { a: sm.a.mean, bA: sm.bA.mean, bM: sm.bM.mean, sigma: sm.sigma.mean, bAsd: sm.bA.sd };
    const Dtrue = sm.D_true.mean;
    const mu = A.map((a, i) => me.a + me.bA * a + me.bM * M[i]);
    const shift = Dtrue.map((v, i) => v - Dobs[i]), absShift = shift.map(Math.abs);
    const corShiftSe = S.cor(absShift, Dse);
    const nCloser = Dtrue.filter((v, i) => Math.abs(v - mu[i]) < Math.abs(Dobs[i] - mu[i])).length;
    const order = Dse.map((_, i) => i).sort((p, q) => Dse[q] - Dse[p]);
    const top10 = order.slice(0, 10), bottom10 = order.slice(-10);
    const meanShiftTop = S.mean(top10.map(i => absShift[i])), meanShiftBottom = S.mean(bottom10.map(i => absShift[i]));
    // Worked example: the weight a state's own measurement gets, given sigma and its standard error.
    const sigR = S.round(me.sigma, 2), seR = S.round(Dse[iMax], 2), seMinR = S.round(Dse[iMin], 2);
    const wEx = sigR ** 2 / (sigR ** 2 + seR ** 2), wMin = sigR ** 2 / (sigR ** 2 + seMinR ** 2);
    const wExact = me.sigma ** 2 / (me.sigma ** 2 + Dse[iMax] ** 2);
    const approxMax = wExact * Dobs[iMax] + (1 - wExact) * mu[iMax];

    // Error in a predictor: a seeded simulation with true slope 1.
    const r = new E.RNG('m42-attenuation'), nSim = 400, trueSlope = 1;
    const xT = Array.from({ length: nSim }, () => r.normal(0, 1));
    const ySim = xT.map(x => trueSlope * x + r.normal(0, 0.5));
    const eSim = S.standardize(Array.from({ length: nSim }, () => r.normal(0, 1)));
    const xNoisy = tau => xT.map((x, i) => x + tau * eSim[i]);
    const slopeAt = tau => E.fit.simpleRegression(xNoisy(tau), ySim);
    const slope0 = slopeAt(0).slope, slope1 = slopeAt(1).slope, slope2 = slopeAt(2).slope;
    const theory = tau => trueSlope * S.variance(xT) / (S.variance(xT) + tau * tau);

    // Missing data in the milk table.
    const nMilk = data.milk.length, nMiss = data.milk.filter(d => d['neocortex.perc'] === null).length;
    const nOtherMissing = data.milk.filter(d => d['kcal.per.g'] === null || d.mass === null).length;

    // Three missingness mechanisms: diagrams and a seeded simulation (studying S -> homework H, true slope 0.6).
    const gA = 'S -> H; H -> H*; D -> H*', gB = 'S -> H; S -> D; H -> H*; D -> H*', gD = 'S -> H; H -> D; H -> H*; D -> H*';
    const dsep = (g, Z) => E.dag.dSeparated(E.dag.parse(g), 'D', 'H', Z);
    const sepFacts = { a: dsep(gA, []), b0: dsep(gB, []), bS: dsep(gB, ['S']), d0: dsep(gD, []), dS: dsep(gD, ['S']) };
    const rm = new E.RNG('m42-homework'), nH = 4000, bH = 0.6;
    const Sx = Array.from({ length: nH }, () => rm.normal(0, 1)), Hx = Sx.map(s => bH * s + rm.normal(0, 1));
    const u = Sx.map(() => rm.uniform());
    const keep = { all: Sx.map(() => true), a: u.map(v => v > 0.3), b: Sx.map(s => s < 0.5), d: Hx.map(h => h > -0.5) };
    const cc = Object.fromEntries(Object.entries(keep).map(([k, m]) => {
      const f = E.fit.simpleRegression(Sx.filter((_, i) => m[i]), Hx.filter((_, i) => m[i]));
      return [k, { slope: f.slope, se: f.seSlope, kept: m.filter(Boolean).length / nH }];
    }));

    return {
      N, loc, pop, iMove: S.argmax(absShift), Dobs, Dse, M, A, dataErr, iMax, iMin, corSePop, seRawMax: wd[iMax]['Divorce SE'], seRawMin: wd[iMin]['Divorce SE'],
      nameMax: wd[iMax].Location, nameMin: wd[iMin].Location, divMax: wd[iMax].Divorce,
      obsMax: Dobs[iMax], muMax: mu[iMax],
      naive: { bA: naive.coef.bA, bM: naive.coef.bM, sigma: Math.exp(naive.coef.ls), bAse: naive.se[1] }, me, m2: post.extra.m15_2, rhat: post.rhat_max,
      Dtrue, mu, shift, absShift, corShiftSe, nCloser, meanShiftTop, meanShiftBottom, sigR, seR, seMinR, wEx, wMin, approxMax,
      xT, ySim, xNoisy, slopeAt, slope0, slope1, slope2, theory, trueSlope, nSim,
      nMilk, nMiss, nOtherMissing, gB, gD, sepFacts, cc, bH, nH,
    };
  },

  claims: [
    c => c.N === 50 && c.dataErr < 1e-4,                              // the lesson and the PyMC script standardise identically
    c => c.rhat < 1.02,
    c => c.corSePop < -0.5,                                           // small states have noisier divorce rates
    c => c.seRawMax > 5 * c.seRawMin,
    c => Math.abs(c.me.bA - c.naive.bA) < 0.1,                        // in these data the slope for age barely moves
    c => c.me.bA < -0.4 && c.naive.bA < -0.4,
    c => Math.abs(c.me.bA + 0.61) < 0.03 && Math.abs(c.naive.bA + 0.61) < 0.03,   // book tables: -0.61 in both fits
    c => c.me.sigma < c.naive.sigma,                                  // part of the scatter is now attributed to measurement
    c => c.corShiftSe > 0.4,
    c => c.meanShiftTop > 3 * c.meanShiftBottom,
    c => c.nCloser >= 45,                                             // nearly every state moves toward the regression line
    c => c.wEx > 0.1 && c.wEx < 0.5 && c.wMin > 0.9,
    c => Math.abs(c.wEx * c.obsMax + (1 - c.wEx) * c.muMax - c.approxMax) < 0.01,   // rounding the inputs barely changes the weighted average
    c => Math.abs(c.approxMax - c.Dtrue[c.iMax]) < 0.15,              // the precision-weighted formula is close to the full posterior
    c => Math.abs(c.slope0 - 1) < 0.06,
    c => c.slope1 > 0.45 && c.slope1 < 0.55,
    c => Math.abs(c.slope1 - c.theory(1)) < 0.05 && c.slope2 < 0.3,
    c => c.nMilk === 29 && c.nMiss === 12 && c.nOtherMissing === 0,
    c => c.sepFacts.a === true && c.sepFacts.b0 === false && c.sepFacts.bS === true && c.sepFacts.d0 === false && c.sepFacts.dS === false,
    c => Math.abs(c.cc.a.slope - c.bH) < 2.5 * c.cc.a.se && Math.abs(c.cc.b.slope - c.bH) < 2.5 * c.cc.b.se,
    c => c.cc.d.slope < c.bH - 4 * c.cc.d.se,                         // missingness caused by the value itself biases the slope
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Data that come with error bars',
      body: c => md`
The divorce data from earlier lessons give one divorce rate per US state. Each rate is an **estimate** from a sample, and the table also reports its **standard error**.

The standard errors are far from equal:

- ${c.nameMin}: standard error **${fmt(c.seRawMin, 2)}**
- ${c.nameMax}: standard error **${fmt(c.seRawMax, 2)}** (on a divorce rate of ${fmt(c.divMax, 1)})

A regression on the reported rates treats all ${c.N} numbers as equally exact. That throws away information you were given.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What should happen to a noisy state?',
      body: c => md`
Suppose a model is told each state's standard error and estimates each state's **true** divorce rate, using a regression on age at marriage and marriage rate to say what a state like it usually looks like.

${c.nameMax} has the largest standard error. Where will the model put its true rate, compared with the reported one?`,
      options: [
        { text: 'Closer to what the regression expects for a state like it', correct: true, why: md`A noisy measurement is weak evidence, so the other source of information, the regression, gets more say.` },
        { text: 'Exactly at the reported rate: that is the measurement', why: md`That is what ignoring the standard error does. A measurement with a large error bar is compatible with many true values.` },
        { text: 'Further from the regression line: noisy states are the outliers', why: md`Noise scatters reported rates away from the line. The model's job is to undo part of that scatter, not add to it.` },
      ],
      reveal: c => md`
Which states are the noisy ones? The correlation between the standard error and the logarithm of state population is **${fmt(c.corSePop, 2)}**: the smaller the state, the noisier its rate. So the error is concentrated in particular states, and ignoring it can distort a regression in either direction. Next: the fitted model.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Shrinkage toward the line',
      body: md`
A model that treats each reported rate as a noisy reading of an unknown true rate was fitted with PyMC. Grey points are the reported divorce rates, coloured points the posterior means of the true rates, and each grey segment joins the two for one state.

Look at which states move, then switch the view to plot the size of each move against the state's standard error.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'view', label: 'view', options: ['divorce against age at marriage', 'size of the move against standard error'], value: 'divorce against age at marriage' }],
          height: 340,
          view: s => {
            if (s.view.startsWith('size')) return {
              x: [0, 1.5], y: [0, 1.5], xLabel: 'standard error of the divorce rate (standardised units)', yLabel: 'distance moved',
              points: [{ xs: c.Dse, ys: c.absShift, color: 0, label: 'one state', tip: i => `${c.loc[i]}: SE ${c.Dse[i].toFixed(2)}, moved ${c.absShift[i].toFixed(2)}` }],
              texts: [c.iMax, c.iMin].map(i => ({ x: c.Dse[i], y: c.absShift[i], text: c.loc[i], dx: 8, dy: -6 })),
              readout: md`Correlation between standard error and distance moved: **${fmt(c.corShiftSe, 2)}**. The ten noisiest states moved ${fmt(c.meanShiftTop, 2)} on average, the ten most precise ${fmt(c.meanShiftBottom, 2)}.`,
              out: { seen: 1 },
            };
            return {
              x: [-2.6, 3.2], y: [-2.4, 2.4], xLabel: 'median age at marriage (standardised)', yLabel: 'divorce rate (standardised)',
              segments: c.A.map((a, i) => ({ x1: a, y1: c.Dobs[i], x2: a, y2: c.Dtrue[i] })),
              curves: [{ fn: x => c.me.a + c.me.bA * x, color: 1, dash: true, label: 'regression line at average marriage rate' }],
              points: [
                { xs: c.A, ys: c.Dobs, color: 'var(--muted)', r: 3.5, opacity: 0.9, label: 'reported', tip: i => `${c.loc[i]} reported ${c.Dobs[i].toFixed(2)} (SE ${c.Dse[i].toFixed(2)})` },
                { xs: c.A, ys: c.Dtrue, color: 0, r: 4, label: 'posterior mean of the true rate', tip: i => `${c.loc[i]} estimated true ${c.Dtrue[i].toFixed(2)}` },
              ],
              texts: [{ x: c.A[c.iMove], y: c.Dobs[c.iMove], text: c.loc[c.iMove], dx: 8, dy: 4 }],
              readout: md`${c.nCloser} of ${c.N} states end up closer to the model's prediction for them than their reported rate was. (The line is drawn for an average marriage rate, so a state's own prediction can sit a little off it.)`,
              out: { seen: 0 },
            };
          },
        },
      }),
      goal: 'Switch to the view that plots the size of each move against the standard error.',
      done: (c, w) => w.seen === 1,
      solution: () => ({ view: 'size of the move against standard error' }),
      feedback: {
        right: c => md`
Precise states stay put. Noisy states are pulled toward what the regression expects, and the pull grows with the standard error.

Information also flows the other way: the line is now fitted to the true rates, so noisy states have less say in where it goes. Here the slope for age at marriage is ${fmt(c.me.bA, 2)} with the error model and ${fmt(c.naive.bA, 2)} without, almost unchanged (the book's tables show the same, about ${fmt(c.me.bA, 2)} in both fits, although its prose suggests the slope moves), while the residual spread $\sigma$ falls from ${fmt(c.naive.sigma, 2)} to ${fmt(c.me.sigma, 2)} because part of the scatter is now explained as measurement noise. In other data sets the coefficients can move a lot, and not always toward zero.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Give each state an unknown true value',
      body: md`
Think about how a measurement arises. If the true rate were known, the reported rate would be a draw scattered around it, with the standard error as its spread:

$$D_{\text{obs},i} \sim \text{Normal}(\qa{D_{\text{true},i}},\ \text{SE}_i)$$

The [[a:true rate]] is not known, so it becomes a **parameter**, one per state. The regression then explains the true rates, not the reported ones:

$$\qa{D_{\text{true},i}} \sim \text{Normal}(\qb{\alpha + \beta_A A_i + \beta_M M_i},\ \sigma)$$

$A$ is median age at marriage and $M$ the marriage rate, both standardised. In the figure the grey points are $D_{\text{obs}}$, the coloured points the posterior means of $\qa{D_{\text{true}}}$, and the dashed line is the [[b:regression]]. Each true rate is pulled from two sides: by its own measurement, and by where the regression expects a state like it to be. This is **measurement error** handled inside the model.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          view: () => ({
            x: [-2.6, 3.2], y: [-2.4, 2.4], xLabel: 'median age at marriage (standardised)', yLabel: 'divorce rate (standardised)',
            segments: c.A.map((a, i) => ({ x1: a, y1: c.Dobs[i], x2: a, y2: c.Dtrue[i] })),
            curves: [{ fn: x => c.me.a + c.me.bA * x, color: 1, dash: true }],
            points: [
              { xs: c.A, ys: c.Dobs, color: 'var(--muted)', r: 3.5, opacity: 0.9 },
              { xs: c.A, ys: c.Dtrue, color: 0, r: 4 },
            ],
            legend: [{ label: 'reported', color: 'var(--muted)', kind: 'dot' }, { label: 'posterior mean of the true rate', color: 0, kind: 'dot' }, { label: 'regression at average marriage rate', color: 1, dash: true }],
          }),
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: how hard is one state pulled?',
      body: c => md`
If the regression line and $\sigma$ were known exactly, the posterior mean of a state's true rate would be a weighted average of its measurement and the regression's prediction. In standardised units the fitted $\sigma$ is about ${fmt(c.sigR, 2)}. ${c.nameMax} has a reported rate of ${fmt(c.obsMax, 2)} with $\text{SE} = ${fmt(c.seR, 2)}$, and the regression predicts ${fmt(c.muMax, 2)} for it. Where does its true rate end up?`,
      lines: [
        md`The measurement gets weight $w = \dfrac{\sigma^2}{\sigma^2 + \text{SE}^2}$: the more precise the measurement relative to the scatter around the regression, the larger its weight.`,
        c => md`$w = \dfrac{${fmt(c.sigR, 2)}^2}{${fmt(c.sigR, 2)}^2 + ${fmt(c.seR, 2)}^2} \approx ${fmt(c.wEx, 2)}$.`,
        c => md`Weighted average: $${fmt(c.wEx, 2)} \times ${fmt(c.obsMax, 2)} + ${fmt(1 - c.wEx, 2)} \times ${fmt(c.muMax, 2)} \approx ${fmt(c.approxMax, 2)}$.`,
        c => md`The full model, which is also uncertain about the line and $\sigma$, gives a posterior mean of ${fmt(c.Dtrue[c.iMax], 2)}. The shortcut is close.`,
      ],
      ask: c => md`Why does the estimate for ${c.nameMax} lean mostly on the regression?`,
      options: [
        { text: 'Its standard error is large compared with σ, so its measurement is less precise than the regression\'s prediction', correct: true, why: md`This is precision weighting, the same arithmetic as partial pooling, with the regression line playing the role of the grand mean. The weight depends on $\text{SE}$ and $\sigma$ only.` },
        { text: 'Its reported rate is far from the line, and far values get less weight', misconception: 'weight-by-extremeness', why: md`The weight formula does not contain the reported value at all. A precisely measured state far from the line would stay where it is.` },
        { text: 'It is a small state, and small states matter less', misconception: 'slip', why: md`Size matters only through the standard error: a small state has a noisier rate. Nothing in the model down-weights a state for being small as such.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'measurement-weight', support: true,
      body: c => md`
A model treats each state's reported divorce rate as a noisy reading of a true rate, and a regression explains the true rates with residual standard deviation $\sigma = ${fmt(c.sigR, 2)}$ (standardised units). With the regression taken as known, a state's own measurement gets weight

$$w = \frac{\sigma^2}{\sigma^2 + \text{SE}^2}$$

${c.nameMin} has the smallest standard error, $\text{SE} = ${fmt(c.seMinR, 2)}$. What weight does its own measurement get?`,
      answer: c => ({ value: c.wMin, tol: 0.01 }),
      digits: 2,
      hints: [md`Square both numbers first, then divide $\sigma^2$ by the sum of the two squares.`],
      feedback: {
        right: c => md`$w \approx ${fmt(c.wMin, 2)}$: the measurement for ${c.nameMin} is taken almost at face value. For ${c.nameMax} ($\text{SE} = ${fmt(c.seR, 2)}$) the same formula gives ${fmt(c.wEx, 2)}.`,
        wrong: c => md`$w = ${fmt(c.sigR, 2)}^2 / (${fmt(c.sigR, 2)}^2 + ${fmt(c.seMinR, 2)}^2) \approx ${fmt(c.wMin, 2)}$. A small standard error makes the denominator barely larger than the numerator.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'flatten-slope',
      title: 'When the predictor is the noisy one',
      body: c => md`
Now put the error on the other side. A simulated data set (seeded, ${c.nSim} points): $y$ depends on $x$ with a true slope of ${c.trueSlope}, and the true $x$ has standard deviation 1. You only have a noisy reading of $x$, and the slider sets the size of its error.

With one predictor and independent error, the fitted slope is roughly the true slope times

$$\frac{\text{variance of true } x}{\text{variance of true } x + \text{variance of the error}}$$

**Set the error so that the fitted slope is about half the true slope** (between 0.45 and 0.55).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'tau', label: 'SD of the error in x', min: 0, max: 2, step: 0.05, value: 0 }],
          height: 320,
          view: s => {
            const xs = c.xNoisy(s.tau), f = c.slopeAt(s.tau);
            const xm = Math.min(6, 3.8 / Math.max(Math.abs(f.slope), 0.01));
            return {
              x: [-6, 6], y: [-4, 4], xLabel: 'x as measured', yLabel: 'y',
              points: [{ xs, ys: c.ySim, color: 'var(--muted)', r: 2.5, opacity: 0.6 }],
              curves: [
                { x: [-4, 4], y: [-4 * c.trueSlope, 4 * c.trueSlope], color: 1, dash: true, label: 'true relationship (slope 1)' },
                { x: [-xm, xm], y: [f.intercept - f.slope * xm, f.intercept + f.slope * xm], color: 0, label: 'fitted to the noisy x' },
              ],
              readout: md`Fitted slope **${fmt(f.slope, 2)}** (standard error ${fmt(f.seSlope, 2)}). The attenuation formula predicts ${fmt(c.theory(s.tau), 2)}.`,
              out: { slope: f.slope },
            };
          },
        },
      }),
      check: (c, w) => (w.slope > 0.45 && w.slope < 0.55 ? true : { ok: false, msg: md`The fitted slope is ${fmt(w.slope, 2)}. ${w.slope >= 0.55 ? 'Add more error.' : 'That is too much error.'}` }),
      solution: () => ({ tau: 1 }),
      hints: [md`The slope is halved when the error variance equals the variance of the true predictor.`, md`The true predictor has standard deviation 1, so try an error standard deviation of 1.`],
      feedback: {
        right: (c, w) => md`
With error as large as the real variation in $x$, half the spread of the measured predictor is noise and the slope is ${fmt(w.slope, 2)}. This is **attenuation**: noise spreads the points out horizontally without moving them vertically, which flattens the cloud. The standard error stays small and more data only narrows the interval around the wrong value.

The remedy is the same as before: model the true $x$ as an unknown with the reading scattered around it. With several predictors the direction is no longer guaranteed, because a precisely measured variable can soak up the effect of a noisy one it is correlated with.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'missing-as-parameter',
      title: 'Missing: the limit of noisy',
      body: c => md`
Let a standard error grow without bound and the measurement says nothing at all. That is a **missing value**: measurement error taken to its extreme.

Why a value is missing matters. Values can be missing completely at random (**MCAR**), at random given other recorded variables (**MAR**), or not at random because they depend on the missing value itself (**MNAR**).

A table of primate milk has ${c.nMilk} species. Milk energy and body mass are recorded for all of them, but neocortex size is missing for **${c.nMiss}**. You want to regress milk energy on neocortex size and body mass.

What does the measurement-error view suggest doing with the ${c.nMiss} incomplete species?`,
      options: [
        { text: 'Keep them, and give each missing neocortex value its own parameter with a distribution learned from the observed ones', correct: true, why: c => md`This is **imputation inside the model**. The distribution of the observed neocortex values acts as a prior for the missing ones, the regression refines it, and the uncertainty about each missing value is carried into the coefficients. The ${c.nMiss} species still contribute their body mass and milk energy.` },
        { text: 'Drop them and analyse the complete rows', misconception: 'complete-case-safe', why: c => md`This **complete-case analysis** discards ${c.nMiss} of ${c.nMilk} species, including their perfectly good body mass and milk energy. Depending on why the values are missing it can also bias the result.` },
        { text: 'Fill each gap with the mean of the observed neocortex values', misconception: 'mean-imputation-safe', why: md`A filled-in constant tells the model the value is known exactly when it is not. The result is intervals that are too narrow, and the filled-in species sit at the mean whatever their body mass, which weakens the association between neocortex and the other variables.` },
      ],
      hints: [md`For a noisy value you added a parameter for the true value. What changes when there is no measurement at all?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'why-missing',
      title: 'Why is it missing?',
      body: md`
Whether imputing, or even dropping rows, is safe depends on **what causes the missingness**. Draw it.

Students study ($S$), which improves their homework ($H$). Some dogs eat the homework ($D$), so you see only $H^*$: the homework with gaps. In this version, dogs of students who study a lot feel ignored and eat more homework: $S \rightarrow D$.

The gaps are harmless if $D$ tells you nothing about $H$ beyond what you already use. **Click a variable to adjust for it so that $D$ and $H$ are no longer connected by an open path.**`,
      widget: c => ({
        type: 'dag',
        params: {
          graph: c.gB, pos: { S: [0.1, 0.1], H: [0.9, 0.1], D: [0.1, 0.9], 'H*': [0.9, 0.9] },
          exposure: 'D', outcome: 'H', mode: 'condition', showVerdict: false,
          readout: (s, info) => (info.nOpen === 0 ? md`No open path between $D$ and $H$: given what you adjusted for, missingness carries no information about the homework score.` : md`${info.nOpen} open path${info.nOpen === 1 ? '' : 's'} between $D$ and $H$: which homework goes missing is related to how good it was.`),
        },
      }),
      check: (c, w) => (w.dSeparated ? true : { ok: false, msg: w.conditioned.includes('H*') ? md`$H^*$ is a collider ($H \rightarrow H^* \leftarrow D$). Adjusting for it opens a path. Leave it alone and look at the fork.` : md`The path $D \leftarrow S \rightarrow H$ is still open: students who study more both score higher and lose more homework.` }),
      solution: () => ({ conditioned: ['S'] }),
      wrongExample: () => ({ conditioned: ['H*'] }),
      hints: [md`Find the variable that causes both the missingness and the homework score.`, md`A fork is closed by adjusting for its middle node, here $S$.`],
      feedback: {
        right: md`
Adjusting for $S$ closes the only open path. Since the model of homework already includes studying, this kind of missingness does no harm, as long as the cause of missingness is observed and in the model.

If nothing pointed into $D$ at all (dogs eat at random), there would be no path to close: you would lose data but gain no bias.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'value-causes-missingness',
      title: 'The case no adjustment fixes',
      body: c => md`
Students study ($S$), which improves their homework ($H$). Dogs ($D$) eat some of it, so only $H^*$, the homework with gaps, is seen. Now dogs prefer to eat **bad** homework: the value itself causes its own absence, $H \rightarrow D$.

A seeded simulation of ${c.nH.toLocaleString('en-GB')} students with a true slope of homework on studying of ${fmt(c.bH, 1)} gives these slopes from the rows that survive:

- homework lost at random (${pct(1 - c.cc.a.kept, 0)} missing): **${fmt(c.cc.a.slope, 2)}**
- lost when the student studied a lot (${pct(1 - c.cc.b.kept, 0)} missing): **${fmt(c.cc.b.slope, 2)}**
- lost when the homework was poor (${pct(1 - c.cc.d.kept, 0)} missing): **${fmt(c.cc.d.slope, 2)}**

Why can the third one not be repaired by adjusting for an observed variable?`,
      widget: c => ({ type: 'dag', params: { graph: c.gD, pos: { S: [0.1, 0.1], H: [0.9, 0.1], D: [0.1, 0.9], 'H*': [0.9, 0.9] }, exposure: 'D', outcome: 'H', mode: 'condition', showVerdict: false } }),
      options: [
        { text: 'The arrow from H to D is direct, so no other variable sits on that path to be adjusted for', correct: true, why: md`Missingness depends on the very number you cannot see. The observed scores are a selected sample of the high ones, and only a model of the selection process itself (how dogs choose), backed by outside knowledge, could correct that.` },
        { text: 'Too large a share of the homework is missing', misconception: 'missingness-is-amount', why: md`The share matters for precision, not for this bias. The first two mechanisms lose a similar share of rows and still recover the slope.` },
        { text: 'Studying no longer affects homework', misconception: 'slip', why: md`$S \rightarrow H$ is unchanged. What changed is which values of $H$ you get to see.` },
      ],
      hints: [md`Try clicking $S$ on the diagram and see whether $D$ and $H$ become disconnected.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'income-nonresponse',
      title: 'A survey with gaps',
      body: md`
A household survey records age, education and income. A fifth of the respondents left the income question blank. An analyst wants to regress income on education, and proposes to impute each missing income inside the model from that person's age and education.

It is well known that people with very high and very low incomes skip income questions more often than others **of the same age and education**. What does that imply?`,
      options: [
        { text: 'Income itself causes its own missingness, so imputing from age and education will not remove the bias', correct: true, why: md`Among people with the same age and education, the observed incomes are not a fair sample of all incomes: the extremes are thinned out. The imputation model learns from the observed ones and so fills the gaps with values that are too ordinary. Only a model of the non-response itself, with outside information, could help.` },
        { text: 'Nothing: the imputation uses the variables that are observed, which is all that is required', misconception: 'missingness-is-amount', why: md`That is enough when the observed variables are what drive the missingness. Here missingness depends on the unseen value even after age and education are taken into account.` },
        { text: 'Drop the incomplete rows instead: complete rows cannot be biased', misconception: 'complete-case-safe', why: md`The complete rows are exactly the selected ones. Dropping the rest keeps the bias and loses the age and education data of a fifth of the sample.` },
        { text: 'Only a fifth is missing, so the bias is negligible', misconception: 'missingness-is-amount', why: md`How much is missing bounds the damage but does not describe it. A fifth missing from the tails of a distribution can change a slope noticeably.` },
      ],
      hints: [md`Draw income, education and "answered the question". Which arrows point into "answered"?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-measurement-missing',
      title: 'From memory',
      body: md`Without looking back: how does a model use a measurement that comes with a standard error, what does error in a predictor do to its slope, and when is a missing value safe to impute?`,
      model: md`
The measured value is treated as a draw around an unknown true value, with the standard error as its spread. The true value becomes a parameter, and the regression explains the true values. Noisy measurements are pulled toward what the regression expects, more strongly the larger their standard error.

Independent error in a single predictor attenuates its slope toward zero, and more data do not fix that. A missing value is the extreme case of a noisy one and can be imputed as a parameter. That is safe when nothing causes the missingness or when its cause is observed and in the model. It is not safe when the value itself causes its own absence.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A measurement with a standard error is a draw around an unknown **true value**. Make the true value a parameter and let the regression explain it.
- Noisy observations **shrink** toward what the model expects, more for larger standard errors. In the divorce data the correlation between standard error and distance moved is ${fmt(c.corShiftSe, 2)}.
- Error in a single predictor **attenuates** its slope, and more data do not fix it.
- A missing value is the extreme case. **Impute it within the model** as a parameter instead of dropping the row or filling in a constant.
- Whether that is safe depends on the cause of missingness: nothing (safe), an observed variable you adjust for (safe), or the value itself (not fixable without modelling the mechanism). Draw the diagram. The standard labels for these cases are less informative than the arrows.

Next: imputing missing predictors, treating each missing value as a parameter.`,
    },
  ],
};
