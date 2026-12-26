import { md, fmt, pct } from '../../../app/runtime/md.js';

const SNIPPET = `import pymc as pm
import arviz as az

W, L = 6, 3

with pm.Model() as globe_qa:
    # prior
    p = pm.Uniform("p", 0, 1)
    # likelihood
    W_obs = pm.Binomial("W_obs", n=W + L, p=p, observed=W)

# 1. find the peak   2. measure the curvature there
idata = quap(globe_qa)
az.summary(idata, hdi_prob=0.89)`;

export default {
  id: 'm05-quap',
  title: 'Quadratic approximation, and where it fails',
  track: 'modelling',
  minutes: 12,
  question: 'Can a whole posterior be stored as two numbers, and when does that shortcut give a wrong picture?',
  summary: 'Approximate a posterior by a normal curve from its peak and curvature, and recognise when that approximation is poor: little data or a parameter near a boundary.',
  prereqs: ['m04-grid', 'f04-continuous'],
  sources: [
    { book: 'sr', chapter: 2, section: '2.4' },
    { note: '02 - Small Worlds and Large Worlds' },
  ],
  misconceptions: {
    'posterior-sd-is-data-sd': 'Reading the posterior standard deviation of a parameter as the spread of the data',
    'posterior-reveals-truth': 'Reading a posterior summary as the true value plus a measurement error',
    'zero-width-is-certainty': 'Taking a reported width near zero as real certainty when the approximation has broken down',
    'flat-prior-normal-posterior': 'Assuming a flat prior makes the posterior a normal curve',
  },

  setup({ E }) {
    const fitOne = (w, n) => {
      const q = E.fit.quap(t => E.fit.lp.binomial(w, n, t[0]) + E.fit.lp.uniform(t[0], 0, 1), [0.5], ['p']);
      const mode = q.mode[0], sd = q.se[0];
      const exact = E.dist.beta(w + 1, n - w + 1);
      const interior = w > 0 && w < n;
      const normal = interior ? E.dist.normal(mode, sd) : null;
      return {
        w, n, mode, sd, interior,
        closedSd: Math.sqrt(((w / n) * (1 - w / n)) / n),
        exactPdf: x => (x < 0 || x > 1 ? 0 : exact.pdf(x)),
        normalPdf: normal ? x => normal.pdf(x) : null,
        outside: normal ? normal.cdf(0) + 1 - normal.cdf(1) : NaN,
        above1: normal ? 1 - normal.cdf(1) : NaN,
        exactPI: [exact.quantile(0.055), exact.quantile(0.945)],
        quapPI: normal ? [normal.quantile(0.055), normal.quantile(0.945)] : [NaN, NaN],
        peak: Math.max(exact.pdf(Math.min(0.999, Math.max(0.001, w / n))), normal ? normal.pdf(mode) : 0),
      };
    };
    // Same share of water, more tosses.
    const sizes = [9, 18, 36];
    const bySize = Object.fromEntries(sizes.map(n => [n, fitOne((n * 6) / 9, n)]));
    // Nine tosses, every possible count of W.
    const byW = Array.from({ length: 10 }, (_, w) => fitOne(w, 9));
    const outTarget = 0.001, failTarget = 0.1;
    const firstClean = sizes.find(n => bySize[n].outside < outTarget);
    const failing = byW.filter(f => f.interior && f.outside > failTarget).map(f => f.w);
    const z89 = E.dist.normal(0, 1).quantile(0.945);

    // Worked example: the curvature of the log posterior 6 log p + 3 log(1 - p) at its peak, by hand and numerically.
    const W = 6, L = 3, pHat = W / (W + L);
    const curvature = W / pHat ** 2 + L / (1 - pHat) ** 2;
    const logPost = p => W * Math.log(p) + L * Math.log(1 - p), h = 1e-4;
    const curvNumeric = -(logPost(pHat + h) - 2 * logPost(pHat) + logPost(pHat - h)) / h ** 2;
    const sdFromCurv = 1 / Math.sqrt(curvature);

    // Which data set to trust the approximation on.
    const cases = { big: fitOne(300, 900), rare: fitOne(1, 9), small: fitOne(2, 3) };
    const piGap = f => Math.max(Math.abs(f.quapPI[0] - f.exactPI[0]), Math.abs(f.quapPI[1] - f.exactPI[1]));

    // Transfer: every trial a success (8 responders among 8 patients).
    const all = fitOne(8, 8);
    const pAllIf70 = 0.7 ** 8;

    return {
      sizes, bySize, byW, outTarget, failTarget, firstClean, failing, z89, base: bySize[9],
      W, L, pHat, curvature, curvNumeric, sdFromCurv, all, pAllIf70, cases, gapBig: piGap(cases.big), gapRare: piGap(cases.rare), gapSmall: piGap(cases.small),
      gap9: Math.abs(bySize[9].quapPI[1] - bySize[9].exactPI[1]), gap36: Math.abs(bySize[36].quapPI[1] - bySize[36].exactPI[1]),
    };
  },

  claims: [
    c => Math.abs(c.base.mode - 0.667) < 0.001 && Math.abs(c.base.sd - 0.157) < 0.001,       // the note: mean 0.67, sd 0.16
    c => Math.abs(c.base.quapPI[0] - 0.42) < 0.005 && Math.abs(c.base.quapPI[1] - 0.92) < 0.005,   // the note: 0.42 to 0.92
    c => c.byW.filter(f => f.interior).every(f => Math.abs(f.sd - f.closedSd) < 1e-5 && Math.abs(f.mode - f.w / f.n) < 1e-5),
    c => c.sizes.every(n => Math.abs(c.bySize[n].sd - c.bySize[n].closedSd) < 1e-5),
    c => Math.abs(c.bySize[36].sd / c.bySize[9].sd - 0.5) < 1e-4,
    c => c.base.quapPI[1] > c.base.exactPI[1] + 0.05,                                       // too much on the right at n = 9
    c => Math.abs(c.bySize[36].quapPI[1] - c.bySize[36].exactPI[1]) < 0.02 && c.gap36 < c.gap9,
    c => c.base.above1 > 0.015 && c.base.above1 < 0.02,
    c => c.firstClean === 36,
    c => JSON.stringify(c.failing) === '[1,8]',
    c => c.byW[1].quapPI[0] < 0,                                                            // interval reaches below zero
    c => Math.abs(c.z89 - 1.598) < 0.001,
    c => Math.abs(c.curvature - 40.5) < 1e-9 && Math.abs(c.curvNumeric - c.curvature) < 1e-3,
    c => Math.abs(c.sdFromCurv - c.base.sd) < 1e-5,                                         // the hand calculation equals E.fit.quap
    c => c.all.mode > 0.99 && c.all.sd < 1e-6,                                              // 8 of 8: stuck at the boundary
    c => Math.abs(c.all.exactPI[0] - 0.725) < 0.001 && Math.abs(c.all.exactPI[1] - 0.994) < 0.001,
    c => Math.abs(c.pAllIf70 - 0.0576) < 0.0001,
    c => c.gapBig < 0.002 && c.gapRare > 0.1 && c.gapSmall > 0.1 && c.cases.big.outside < 1e-6 && c.cases.small.outside > 0.1,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A posterior in two numbers',
      body: c => md`
Grid approximation breaks down beyond a couple of parameters. The next engine, **quadratic approximation**, rests on one observation: near its peak, a posterior usually looks like a normal curve.

A normal curve is completely described by two numbers, its centre and its standard deviation. So if the approximation is good, a posterior can be stored and reported as two numbers per parameter, however many parameters there are.

For the globe data (6 W in 9 tosses, flat prior) the two numbers are a centre of **${fmt(c.base.mode, 2)}** and a standard deviation of **${fmt(c.base.sd, 2)}**. For this model the exact posterior is also known (a **beta distribution**), so the shortcut can be checked.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Where will it be wrong?',
      body: c => md`
The posterior for the share of water $p$ after 6 W in 9 globe tosses is approximated by a normal curve centred on ${fmt(c.base.mode, 2)} with standard deviation ${fmt(c.base.sd, 2)}.

Compared with the exact posterior, where do you expect the normal curve to be most wrong?`,
      options: [
        { text: 'On the right: a normal curve keeps going past p = 1, where the true posterior must be zero', correct: true, why: md`A normal curve is symmetric and has no edges. The true posterior is squeezed against the limit at 1.` },
        { text: 'At the peak: the two curves will have different modes', why: md`The mode is the one thing the approximation gets exactly right, because it is fitted there.` },
        { text: 'Nowhere: with a flat prior the posterior is exactly normal', misconception: 'flat-prior-normal-posterior', why: md`The exact posterior here is skewed, with a longer tail on the left, and it lives only between 0 and 1.` },
      ],
      reveal: md`Next you will lay the normal curve over the exact posterior and see how the mismatch changes with the amount of data.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'More data, better fit',
      body: md`
The solid curve is the exact posterior and the dashed curve its quadratic approximation. The share of water stays at two thirds while the number of tosses doubles and doubles again.

The readout gives the probability that the approximation puts on impossible values, below 0 or above 1.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'size', label: 'tosses (two thirds W)', options: c.sizes, value: 9 }],
          xLabel: 'share of water, p', yLabel: 'density', height: 300,
          view: s => {
            const f = c.bySize[s.size];
            return {
              x: [0, 1.2], y: [0, c.bySize[36].peak * 1.12],
              curves: [
                { fn: f.exactPdf, n: 400, color: 0, area: true, label: 'exact posterior' },
                { fn: f.normalPdf, n: 400, color: 1, dash: true, label: 'quadratic approximation' },
              ],
              vlines: [{ x: 1, label: 'p cannot exceed 1', dash: true }],
              readout: md`**${f.w} W in ${f.n} tosses.** Approximation: centre ${fmt(f.mode, 3)}, sd ${fmt(f.sd, 3)}. 89% interval: exact ${fmt(f.exactPI[0], 2)} to ${fmt(f.exactPI[1], 2)}, approximate ${fmt(f.quapPI[0], 2)} to ${fmt(f.quapPI[1], 2)}. Probability the approximation puts outside 0 to 1: ${pct(f.outside, f.outside < 0.001 ? 3 : 2)}.`,
              out: { outside: f.outside },
            };
          },
        },
      }),
      goal: c => `Find the number of tosses at which the approximation puts less than ${pct(c.outTarget, 1)} of its probability outside the possible range.`,
      done: (c, w) => w.outside < c.outTarget,
      solution: c => ({ size: c.firstClean }),
      feedback: {
        right: c => md`
With 9 tosses the normal curve puts ${pct(c.base.above1, 1)} of its probability above $p = 1$, and its 89% interval ends at ${fmt(c.base.quapPI[1], 2)} where the exact one ends at ${fmt(c.base.exactPI[1], 2)}.

At ${c.firstClean} tosses the two curves nearly coincide, and the upper ends of the intervals differ by ${fmt(c.gap36, 3)} instead of ${fmt(c.gap9, 3)}. As data accumulate, a posterior tends to become narrower and more symmetric around its peak, and the approximation improves with it.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Peak and curvature',
      body: md`
**Quadratic approximation** replaces the [[a:exact posterior]] with a [[b:normal curve]] fitted at its peak. It needs two things:

1. **The mode.** An optimiser climbs the posterior to its top, using only the local slope.
2. **The curvature of the log posterior at the top.** A sharply curved peak means a narrow curve.

$$\qb{\text{Normal}(\text{mode},\ \sigma)} \qquad \text{with} \qquad \sigma = \frac{1}{\sqrt{\text{curvature}}}$$

The name comes from the logarithm of a normal curve, which is a parabola, a quadratic function. Fitting a parabola to the *log* posterior at its peak is the same as fitting a normal curve to the posterior. With several parameters the curvature is a matrix of second derivatives, the **Hessian**.

Nothing else about the posterior is used: not its tails, and not the limits of the parameter.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: 6 W in 9 tosses',
      body: c => md`
A globe lands on water ${c.W} times in ${c.W + c.L} tosses and the prior on the share of water $p$ is flat. Find the quadratic approximation of the posterior and its 89% interval.`,
      lines: [
        c => md`**Log posterior.** The posterior is proportional to $p^{${c.W}}(1-p)^{${c.L}}$, so up to a constant its logarithm is $${c.W}\log p + ${c.L}\log(1-p)$.`,
        c => md`**Mode.** The slope $${c.W}/p - ${c.L}/(1-p)$ is zero at $\hat p = ${c.W}/${c.W + c.L} \approx ${fmt(c.pHat, 3)}$.`,
        c => md`**Curvature at the mode.** The second derivative is $-${c.W}/p^2 - ${c.L}/(1-p)^2$. At $\hat p$ its size is $${fmt(c.W / c.pHat ** 2, 1)} + ${fmt(c.L / (1 - c.pHat) ** 2, 1)} = ${fmt(c.curvature, 1)}$.`,
        c => md`**Width.** $\sigma = 1/\sqrt{${fmt(c.curvature, 1)}} \approx ${fmt(c.sdFromCurv, 3)}$. The approximation is Normal(${fmt(c.pHat, 2)}, ${fmt(c.sdFromCurv, 2)}).`,
        c => md`**Interval.** The middle 89% of a normal curve is the centre $\pm\ ${fmt(c.z89, 2)}\,\sigma$: from ${fmt(c.base.quapPI[0], 2)} to ${fmt(c.base.quapPI[1], 2)}.`,
      ],
      ask: md`Why does a larger curvature at the peak give a smaller standard deviation?`,
      options: [
        { text: 'A sharply curved log posterior falls away quickly on both sides of the peak, so only values close to the peak stay plausible', correct: true, why: md`Curvature measures how fast plausibility drops as you leave the peak. Fast drop, narrow curve. More data add curvature, which is why the width shrinks as tosses accumulate.` },
        { text: 'Curvature measures how much the individual tosses vary, and more variable data give a narrower curve', misconception: 'posterior-sd-is-data-sd', why: md`The curvature belongs to the log posterior as a function of the parameter $p$. It describes how well $p$ is pinned down, not the spread of the tosses.` },
        { text: 'A larger curvature moves the peak closer to the middle of the range, where curves are narrower', misconception: 'slip', why: md`The curvature is measured *at* the peak and does not move it. Mode and width are two separate pieces of information.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'quap-sd-36', support: true,
      title: 'Your turn: four times the data',
      body: c => md`
With a flat prior, the quadratic approximation of the posterior for a share $p$ after $W$ successes in $N$ trials has its centre at $\hat p = W/N$ and standard deviation

$$\sigma = \sqrt{\frac{\hat p\,(1-\hat p)}{N}}$$

For 6 W in 9 globe tosses that is ${fmt(c.base.sd, 3)}. What is it for **24 W in 36 tosses**?`,
      answer: c => ({ value: c.bySize[36].sd, tol: 0.003 }),
      digits: 3,
      hints: [md`$\hat p$ is the same in both cases. Only $N$ changes, by a factor of 4.`, md`Four times the data under a square root: half the standard deviation.`],
      feedback: {
        right: c => md`${fmt(c.bySize[36].sd, 3)}, exactly half. You may recognise the formula: it is the standard error of a proportion from classical statistics. With a flat prior, the quadratic approximation's centre is the maximum likelihood estimate and its standard deviation is that estimate's usual standard error. It also shares that method's weaknesses with small samples and near boundaries.`,
        wrong: c => md`Use $\hat p = 24/36$ and $N = 36$ in the formula. The result is half of ${fmt(c.base.sd, 3)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'quap-output-reading',
      title: 'Reading the output',
      body: c => md`
This code fits the globe model (6 W in 9 tosses, flat prior) by quadratic approximation. It reports

- mean **${fmt(c.base.mode, 2)}**, standard deviation **${fmt(c.base.sd, 2)}**
- 89% interval from ${fmt(c.base.quapPI[0], 2)} to ${fmt(c.base.quapPI[1], 2)}

What does this output say?`,
      widget: () => ({ type: 'code', params: { text: SNIPPET, highlight: [13], caption: 'quadratic approximation of the globe model (PyMC, with the quap helper from the notes)' } }),
      options: c => [
        { text: `If the posterior for p is taken to be a normal curve, it is centred on ${fmt(c.base.mode, 2)} with standard deviation ${fmt(c.base.sd, 2)}`, correct: true, why: md`Both numbers describe the fitted normal curve. The interval is computed from that curve too (centre ± ${fmt(c.z89, 2)} standard deviations), so it is only as good as the approximation.` },
        { text: `The true share of water is ${fmt(c.base.mode, 2)}, with a measurement error of ${fmt(c.base.sd, 2)}`, misconception: 'posterior-reveals-truth', why: md`The output describes plausibility over values of $p$ given the model and nine tosses. It does not reveal the true value.` },
        { text: `The tosses had a mean of ${fmt(c.base.mode, 2)} and a standard deviation of ${fmt(c.base.sd, 2)}`, misconception: 'posterior-sd-is-data-sd', why: md`These summarise the posterior for the parameter $p$, not the spread of the data.` },
      ],
      hints: [md`The two numbers are exactly the two things the recipe extracts: the peak, and a width from the curvature.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'quap-boundary-fail',
      title: 'Where it fails',
      body: c => md`
A globe is tossed nine times, the prior on the share of water is flat, and you choose how many tosses came up water. The figure shows the exact posterior and its quadratic approximation.

**Find a count of W for which the approximation puts more than ${pct(c.failTarget, 0)} of its probability on impossible values** (below 0 or above 1).`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'w', label: 'W in 9 tosses', min: 0, max: 9, step: 1, value: 6 }],
          xLabel: 'share of water, p', yLabel: 'density', height: 300, directLabels: false,
          view: s => {
            const f = c.byW[s.w];
            const curves = [{ fn: f.exactPdf, n: 500, color: 0, area: true, label: 'exact posterior' }];
            if (f.interior) curves.push({ fn: f.normalPdf, n: 500, color: 1, dash: true, label: 'quadratic approximation' });
            return {
              x: [-0.3, 1.3], y: [0, f.interior ? 4.6 : 10.5],
              curves,
              bands: [{ x1: -0.3, x2: 0, color: 3, opacity: 0.12 }, { x1: 1, x2: 1.3, color: 3, opacity: 0.12 }],
              texts: [{ x: -0.29, y: f.interior ? 4.3 : 9.8, text: 'impossible' }, { x: 1.01, y: f.interior ? 4.3 : 9.8, text: 'impossible' }],
              readout: f.interior
                ? md`**${f.w} W, ${9 - f.w} L.** Approximation: centre ${fmt(f.mode, 3)}, sd ${fmt(f.sd, 3)}, 89% interval ${fmt(f.quapPI[0], 2)} to ${fmt(f.quapPI[1], 2)}. Probability on impossible values: **${pct(f.outside, 1)}**.`
                : md`**${f.w} W, ${9 - f.w} L.** The posterior peaks exactly at the boundary. The log posterior is still sloping there, so it has no rounded top to fit a parabola to: **no quadratic approximation exists**.`,
              out: { outside: f.interior ? f.outside : -1, interior: f.interior },
            };
          },
        },
      }),
      check: (c, w) => (w.outside > c.failTarget ? true : { ok: false, msg: !w.interior ? md`Here the method does not just do badly, it has nothing to fit. Move one step in from the edge to see a fitted curve that goes wrong.` : md`Only ${pct(w.outside, 1)} lies on impossible values. Move the posterior closer to one of the edges.` }),
      solution: () => ({ w: 1 }),
      hints: [md`The normal curve spills over an edge when its centre is close to that edge.`, md`Try a single W, or a single L.`],
      feedback: {
        right: (c, w) => md`With ${w.w} W in 9 tosses the fitted normal curve puts ${pct(c.byW[w.w].outside, 0)} of its probability outside 0 to 1, and its 89% interval runs from ${fmt(c.byW[w.w].quapPI[0], 2)} to ${fmt(c.byW[w.w].quapPI[1], 2)}. The exact posterior is strongly skewed and stays inside the range. Rare events counted in few trials are exactly this situation.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'quap-when-to-trust',
      body: c => md`
A share $p$ is estimated from a count of successes with a flat prior, and the posterior is summarised by quadratic approximation.

For which of these data sets is the approximation closest to the exact posterior?`,
      options: c => [
        { text: `${c.cases.big.w} successes in ${c.cases.big.n} trials`, correct: true, why: md`Plenty of data and a share well away from 0 and 1: the posterior is narrow and nearly symmetric. The ends of the approximate and exact 89% intervals differ by at most ${fmt(c.gapBig, 4)}.` },
        { text: `${c.cases.rare.w} success in ${c.cases.rare.n} trials`, why: md`Few trials and a share near 0. The fitted normal curve puts ${pct(c.cases.rare.outside, 0)} of its probability below zero, and an end of its 89% interval is off by ${fmt(c.gapRare, 2)}.` },
        { text: `${c.cases.small.w} successes in ${c.cases.small.n} trials`, why: md`The share is in the interior, but three trials leave the posterior wide and skewed. The normal curve puts ${pct(c.cases.small.outside, 0)} of its probability outside 0 to 1.` },
        { text: `${c.all.n} successes in ${c.all.n} trials`, why: md`The posterior peaks on the boundary at $p = 1$, where there is no rounded top to fit. The method fails outright.` },
      ],
      hints: [md`Two things make a posterior close to a normal curve: a lot of data, and a peak far from the limits of the parameter.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'quap-all-successes',
      title: 'Eight out of eight',
      body: c => md`
In a pilot study all ${c.all.n} of ${c.all.n} patients respond to a treatment. With a flat prior on the response rate $p$, the posterior is proportional to $p^{${c.all.n}}$: it rises all the way to $p = 1$ and stops there.

A quadratic approximation run on this posterior returns a centre of ${fmt(c.all.mode, 2)} and a standard deviation of essentially zero. What should you make of that?`,
      options: c => [
        { text: 'The output is meaningless: the peak sits on the boundary, where there is no rounded top whose curvature could be measured', correct: true, why: md`The optimiser ran into the wall at $p = 1$. The log posterior is still rising there, so "curvature at the peak" has no meaning and the reported width is an artefact. The true posterior is wide: its exact 89% interval runs from ${fmt(c.all.exactPI[0], 2)} to ${fmt(c.all.exactPI[1], 2)}.` },
        { text: 'The treatment works for every patient: the response rate is 1 with no uncertainty left', misconception: 'zero-width-is-certainty', why: md`A treatment that works for 70% of patients gives ${c.all.n} responders out of ${c.all.n} about ${pct(c.pAllIf70, 0)} of the time. Eight patients cannot pin the rate down, and a zero width contradicts that.` },
        { text: 'The approximation is fine: a standard deviation near zero correctly shows a very sharp peak', misconception: 'zero-width-is-certainty', why: md`The posterior $p^{${c.all.n}}$ is not sharp. It still gives real plausibility to rates of 0.8 or 0.9.` },
        { text: 'Eight patients are too few for any posterior to exist', misconception: 'slip', why: md`The posterior exists and is known exactly here. What fails is one way of approximating it.` },
      ],
      hints: [md`The recipe needs a rounded top at the mode. Where is the mode of a curve that keeps rising until $p = 1$?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-quap',
      title: 'From memory',
      body: md`Without looking back: what two things does quadratic approximation take from a posterior, what does it report, and in which situations should you distrust it?`,
      model: md`
It finds the posterior **mode** and measures the **curvature** of the log posterior there, then reports a normal curve centred on the mode with standard deviation $1/\sqrt{\text{curvature}}$.

It is poor when data are few or the mode is near a boundary of the parameter, because the true posterior is then skewed while the normal curve is symmetric and spills over the boundary. It fails outright when the mode sits on the boundary. It improves as data accumulate.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Quadratic approximation**: find the posterior mode, measure the curvature of the log posterior there, and report a normal curve with that centre and width.
- For 6 W in 9 tosses it gives ${fmt(c.base.mode, 2)} with standard deviation ${fmt(c.base.sd, 2)}, the same numbers as in your notes.
- It improves as data accumulate: at ${c.firstClean} tosses it is close to the exact posterior.
- It is poor when data are few or the parameter is near a **boundary**, and it fails outright when the peak sits on the boundary.
- It is cheap and scales to many parameters, which is why the next chapters of the track use it for regression.

When the posterior is not close to normal (multilevel models are the main case), the answer is to draw samples from it with **Markov chain Monte Carlo**, which comes later in the track. Next: how to summarise a posterior once you have it.`,
    },
  ],
};
