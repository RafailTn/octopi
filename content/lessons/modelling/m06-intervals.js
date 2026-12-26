import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'm06-intervals',
  title: 'Sampling to summarise: PI and HPDI',
  track: 'modelling',
  minutes: 13,
  question: 'A posterior is a whole curve. How do you report where most of it lies, and can two honest summaries of the same posterior disagree?',
  summary: 'Summarise a posterior from samples: probabilities of regions, percentile intervals and highest posterior density intervals, and say when the two kinds of interval disagree.',
  prereqs: ['m05-quap', 'f10-intervals'],
  sources: [
    { book: 'sr', chapter: 3, section: '3.1' },
    { book: 'sr', chapter: 3, section: '3.2' },
    { note: '03 - Sampling the Imaginary' },
  ],
  misconceptions: {
    'interval-must-hold-peak': 'Assuming every posterior interval contains the most plausible value',
    'pi-is-narrowest': 'Taking the percentile interval for the narrowest interval with its probability',
    'narrower-is-better': 'Taking the narrower of two intervals for the more informative one',
    'interval-about-data': 'Reading an interval for a parameter as a range for future observations',
    'interval-ignores-model': 'Forgetting that a posterior interval is conditional on the model and the prior',
  },

  setup({ E }) {
    const S = E.summary;
    const nGrid = 1000, nDraw = 10000, nDots = 40;
    const make = (w, n, seed) => {
      const g = E.bayes.grid({ n: nGrid, likelihood: p => E.dist.binomial(n, p).pdf(w) });
      const draws = E.bayes.sampleGrid(g, nDraw, seed);
      const sorted = S.sorted(draws);
      // Quantile dots: the middle of each of 40 equal groups of sorted samples.
      const dots = Array.from({ length: nDots }, (_, i) => S.quantile(sorted, (i + 0.5) / nDots, true));
      return { g, draws, sorted, dots, dens: g.posterior.map(v => v / g.step), mode: E.bayes.gridMode(g) };
    };
    const A = '6 W in 9 tosses', B = '3 W in 3 tosses';
    const sets = { [A]: make(6, 9, 'm06-globe'), [B]: make(3, 3, 'm06-three') };
    const globe = sets[A], three = sets[B];

    // Defined boundaries: count samples in a region.
    const nBelow = globe.draws.filter(v => v < 0.5).length;
    const pBelow = nBelow / nDraw;
    const gridBelow = globe.g.x.reduce((a, x, i) => a + (x < 0.5 ? globe.g.posterior[i] : 0), 0);
    const nBetween = globe.draws.filter(v => v > 0.5 && v < 0.75).length;
    const pBetween = nBetween / nDraw;
    const shareBelow = cut => { let lo = 0, hi = nDraw; while (lo < hi) { const m = (lo + hi) >> 1; if (globe.sorted[m] < cut) lo = m + 1; else hi = m; } return lo / nDraw; };
    const dotsBelow = cut => globe.dots.filter(v => v < cut).length;

    // Defined mass.
    const q80 = S.quantile(globe.sorted, 0.8, true);
    const pi80 = S.pi(globe.draws, 0.8);
    const dotsIn80 = globe.dots.filter(v => v >= pi80[0] && v <= pi80[1]).length;
    const intervals = (name, prob) => { const d = sets[name].draws, pi = S.pi(d, prob), hp = S.hpdi(d, prob); return { pi, hp, wPi: pi[1] - pi[0], wHp: hp[1] - hp[0] }; };
    const masses = Array.from({ length: 48 }, (_, i) => 50 + i);
    const table = Object.fromEntries([A, B].map(name => [name, Object.fromEntries(masses.map(m => [m, intervals(name, m / 100)]))]));
    const gapOf = (name, m) => Math.abs(table[name][m].wPi - table[name][m].wHp);
    const maxGapGlobe = Math.max(...masses.map(m => gapOf(A, m)));
    const gapTarget = 0.05;

    // Sample-to-sample noise of the two interval types (30 fresh sets of 1,000 draws).
    const noise = (() => {
      const lowPi = [], lowHp = [];
      for (let r = 0; r < 30; r++) { const d = E.bayes.sampleGrid(globe.g, 1000, `m06-noise-${r}`); lowPi.push(S.pi(d, 0.89)[0]); lowHp.push(S.hpdi(d, 0.89)[0]); }
      return { pi: S.sd(lowPi), hp: S.sd(lowHp) };
    })();

    // Transfer: a poll, where the posterior interval and the classical confidence interval nearly coincide.
    const poll = { n: 1000, yes: 540 };
    const pollPost = E.dist.beta(poll.yes + 1, poll.n - poll.yes + 1);
    poll.pi = [pollPost.quantile(0.025), pollPost.quantile(0.975)];
    const ph = poll.yes / poll.n, se = Math.sqrt((ph * (1 - ph)) / poll.n), z = E.dist.normal(0, 1).quantile(0.975);
    poll.ci = [ph - z * se, ph + z * se];

    return { A, B, sets, globe, three, nDraw, nDots, nBelow, pBelow, gridBelow, nBetween, pBetween, shareBelow, dotsBelow, dotsBelowHalf: dotsBelow(0.5), q80, pi80, dotsIn80, table, masses, gapOf, maxGapGlobe, gapTarget, noise, poll,
      t50: table[B][50], g89: table[A][89], t89: table[B][89] };
  },

  claims: [
    c => Math.abs(c.gridBelow - 0.1719) < 0.0001,                       // the note's grid value
    c => Math.abs(c.pBelow - c.gridBelow) < 0.01,                       // samples agree up to sampling noise (note: 0.1726)
    c => Math.abs(c.pBetween - 0.61) < 0.01,                            // note: 0.6059
    c => Math.abs(c.q80 - 0.76) < 0.01,                                 // note: 0.7607
    c => Math.abs(c.pi80[0] - 0.45) < 0.01 && Math.abs(c.pi80[1] - 0.81) < 0.01,       // note: 0.446 to 0.812
    c => Math.abs(c.t50.pi[0] - 0.705) < 0.01 && Math.abs(c.t50.pi[1] - 0.93) < 0.01,  // note: 0.704 to 0.933
    c => Math.abs(c.t50.hp[0] - 0.84) < 0.01 && Math.abs(c.t50.hp[1] - 1) < 0.002,  // sampled endpoints near the exact Beta(4,1) interval
    c => c.t50.pi[1] < 1 && c.three.mode === 1,                         // the 50% PI leaves out the most plausible value
    c => c.t50.wHp < c.t50.wPi && Math.abs(c.t50.wHp - 0.16) < 0.01 && Math.abs(c.t50.wPi - 0.23) < 0.012,
    c => c.gapOf(c.B, 50) > c.gapTarget && c.maxGapGlobe < c.gapTarget,
    c => c.masses.every(m => c.table[c.A][m].wHp <= c.table[c.A][m].wPi + 1e-9 && c.table[c.B][m].wHp <= c.table[c.B][m].wPi + 1e-9),
    c => Math.abs(c.g89.wPi - c.g89.wHp) < 0.02,
    c => c.noise.hp > c.noise.pi,
    c => Math.abs(c.shareBelow(0.5) - c.pBelow) < 1e-12,
    c => c.dotsBelowHalf === 7 && c.nDots === 40,                       // 7 of 40 dots = 17.5%, against 17.2% exactly
    c => c.dotsBelow(c.q80) === 32 && c.dotsIn80 === 32,                // 80% of 40 dots
    c => c.sets[c.B].dots.filter(v => v >= c.t50.pi[0] && v <= c.t50.pi[1]).length === 20,
    c => Math.abs(c.poll.pi[0] - c.poll.ci[0]) < 0.002 && Math.abs(c.poll.pi[1] - c.poll.ci[1]) < 0.002,
    c => Math.abs(c.poll.ci[0] - 0.509) < 0.001 && Math.abs(c.poll.ci[1] - 0.571) < 0.001,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A bucket of plausible values',
      body: c => md`
You have a posterior for the globe: ${c.A}, flat prior. How probable is it that less than half the globe is water? Which range of values holds most of the plausibility? Those are questions about areas under a curve, which means integrals.

There is an easier route. Imagine a bucket filled with values of $p$, each present in proportion to its posterior plausibility, and draw **${c.nDraw.toLocaleString('en-US')} samples** from it. Every question then becomes a question about a list of numbers.

The figure shows the samples as **${c.nDots} dots**: the samples are sorted and cut into ${c.nDots} equal groups, and each dot marks the middle of one group. So each dot stands for ${fmt(100 / c.nDots, 1)}% of the samples.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          yTicks: [], grid: false, height: 220,
          view: () => ({
            x: [0, 1], y: [0, 1], xLabel: 'share of water, p',
            dotplots: [{ values: c.globe.dots, bins: 25, color: 1 }],
            readout: md`${c.nDots} dots, each standing for ${fmt(100 / c.nDots, 1)}% of the ${c.nDraw.toLocaleString('en-US')} samples from the posterior for ${c.A}.`,
          }),
        },
      }),
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'The middle half',
      body: c => md`
A different data set: **${c.B}**. With a flat prior the posterior rises all the way to $p = 1$, which is its single most plausible value.

You summarise this posterior by its middle 50%: cut off the lowest quarter of the plausibility and the highest quarter, and report what is left.

Does that interval contain $p = 1$?`,
      options: [
        { text: 'No', correct: true, why: md`Cutting off the highest quarter removes the values nearest 1, and that is where the most plausible values are.` },
        { text: 'Yes: an interval summarising the posterior must contain its most plausible value', misconception: 'interval-must-hold-peak', why: md`It seems it should, but this interval is built by cutting equal tails, without looking at where the peak is.` },
      ],
      reveal: md`Next you will see this interval on the samples, next to a second kind of interval that is built differently.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Two kinds of interval',
      body: c => md`
The dots are ${c.nDraw.toLocaleString('en-US')} posterior samples, ${c.nDots} dots in all. Above them are two intervals that hold the same share of the samples:

- the **percentile interval** cuts off equal shares at both ends,
- the **HPDI** is the narrowest interval that holds the share.

Dots inside the interval you choose to highlight are marked. Compare the two intervals for both data sets and for different shares.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'data', label: 'data', options: [c.A, c.B], value: c.A },
            { id: 'mass', label: 'share inside the interval (%)', min: 50, max: 97, step: 1, value: 89 },
            { id: 'show', label: 'highlight dots inside the', options: ['percentile interval', 'HPDI'], value: 'percentile interval' },
          ],
          yTicks: [], grid: false, height: 260,
          view: s => {
            const d = c.sets[s.data], t = c.table[s.data][s.mass];
            const iv = s.show === 'HPDI' ? t.hp : t.pi;
            const inside = d.dots.filter(v => v >= iv[0] && v <= iv[1]).length;
            return {
              x: [0, 1], y: [0, 1], xLabel: 'share of water, p',
              dotplots: [{ values: d.dots, bins: 25, color: 1, mark: v => v >= iv[0] && v <= iv[1] }],
              intervals: [
                { y: 0.93, lo: t.pi[0], hi: t.pi[1], color: 2 },
                { y: 0.8, lo: t.hp[0], hi: t.hp[1], color: 3 },
              ],
              texts: [
                { x: t.pi[0], y: 0.93, text: 'percentile interval', anchor: 'end', dx: -8, dy: 4 },
                { x: t.hp[0], y: 0.8, text: 'HPDI', anchor: 'end', dx: -8, dy: 4 },
              ],
              readout: md`**${s.mass}% intervals, ${s.data}.** Percentile interval: ${fmt(t.pi[0], 2)} to ${fmt(t.pi[1], 2)} (width ${fmt(t.wPi, 3)}). HPDI: ${fmt(t.hp[0], 2)} to ${fmt(t.hp[1], 2)} (width ${fmt(t.wHp, 3)}). Marked: ${inside} of ${c.nDots} dots inside the ${s.show}.`,
              out: { gap: Math.abs(t.wPi - t.wHp), hpTop: t.hp[1], piTop: t.pi[1], inside },
            };
          },
        },
      }),
      goal: c => `Find a data set and a share for which the two intervals differ in width by more than ${c.gapTarget}.`,
      done: (c, w) => w.gap > c.gapTarget,
      solution: c => ({ data: c.B, mass: 50 }),
      feedback: {
        right: c => md`
For ${c.B} at 50%, the percentile interval runs from ${fmt(c.t50.pi[0], 2)} to ${fmt(c.t50.pi[1], 2)} (width ${fmt(c.t50.wPi, 2)}). It leaves out everything above ${fmt(c.t50.pi[1], 2)}, including the peak at $p = 1$. The estimated HPDI runs from ${fmt(c.t50.hp[0], 3)} to ${fmt(c.t50.hp[1], 3)} (width ${fmt(c.t50.wHp, 2)}). Both hold half of the dots.

For ${c.A} the two never differ in width by more than ${fmt(c.maxGapGlobe, 3)}, at any share from 50% to 97%.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Samples turn areas into counts',
      body: c => md`
With samples, a question about the posterior is answered by counting, sorting or taking a percentile.

- The probability of a region is the share of samples in it:

$$\Pr(p < 0.5) \approx \frac{\text{samples below } 0.5}{\text{all samples}}$$

- The value that has a given share of the samples below it is a **percentile** of the samples.

In the figure each [[b:dot]] stands for ${fmt(100 / c.nDots, 1)}% of the samples, so a probability can be read by counting dots. For ${c.A}, ${c.dotsBelowHalf} of the ${c.nDots} dots lie below 0.5, which is ${pct(c.dotsBelowHalf / c.nDots, 1)}. The count over all ${c.nDraw.toLocaleString('en-US')} samples gives ${pct(c.pBelow, 1)}.

Counting works the same way for models with many parameters, and the methods used for large models produce samples and nothing else.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Percentile interval and HPDI',
      body: md`
An interval that holds a stated share $m$ of the posterior is a **compatibility interval** (also called a credible interval). It reports a range of parameter values compatible with the model and the data. Two kinds are in use:

$$\qc{\text{PI}} = \big[\,q_{(1-m)/2},\ q_{(1+m)/2}\,\big]$$

$$\qd{\text{HPDI}} = \text{the narrowest } [a, b] \text{ holding a share } m$$

- The [[c:percentile interval (PI)]] runs between two percentiles $q$ of the samples and leaves the same share in each tail.
- The [[d:highest posterior density interval (HPDI)]] is the narrowest interval with the share. For a smooth, single-peaked posterior it includes the peak. With a finite sample, the estimated interval can miss the peak slightly.

The share itself (50%, 89%, 95%) is a convention. No value of it is special.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: from samples to an interval',
      body: c => md`
You have ${c.nDraw.toLocaleString('en-US')} samples from the posterior for the share of water $p$ (${c.A}, flat prior). Find the posterior probability that $p < 0.5$, and the 80% percentile interval.`,
      lines: [
        c => md`**Count.** ${c.nBelow.toLocaleString('en-US')} of the samples are below 0.5, so $\Pr(p < 0.5) \approx ${c.nBelow} / ${c.nDraw} = ${fmt(c.pBelow, 3)}$. Adding up the grid posterior directly gives ${fmt(c.gridBelow, 3)}: the small difference is sampling noise.`,
        md`**Tails.** An 80% interval leaves 20% of the samples outside. A percentile interval splits that equally: 10% below and 10% above.`,
        c => md`**Percentiles.** Sort the samples. The 10th percentile is ${fmt(c.pi80[0], 2)} and the 90th is ${fmt(c.pi80[1], 2)}.`,
        c => md`**Interval.** The 80% percentile interval is ${fmt(c.pi80[0], 2)} to ${fmt(c.pi80[1], 2)}. As a check, ${c.dotsIn80} of the ${c.nDots} dots lie inside it.`,
      ],
      ask: md`Why the 10th and 90th percentiles, and not the 0th and 80th?`,
      options: [
        { text: 'A percentile interval leaves equal shares outside at both ends, so the excluded 20% is split into 10% and 10%', correct: true, why: md`The range from the 0th to the 80th percentile also holds 80% of the samples, but it puts all of the excluded 20% in the upper tail. Equal tails are what defines the percentile interval.` },
        { text: 'The range from the 10th to the 90th percentile is the narrowest one that holds 80% of the samples', misconception: 'pi-is-narrowest', why: md`Narrowest is the definition of the HPDI. The percentile interval is defined by equal tails, and it is the narrowest only when the posterior is symmetric.` },
        { text: 'The range from the 0th to the 80th percentile would hold less than 80% of the samples', misconception: 'slip', why: md`It holds exactly 80% of them: every sample below the 80th percentile.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'region-probability', support: true,
      title: 'Your turn: a region',
      body: c => md`
The same recipe: the probability of a region is the share of samples that fall in it.

Of ${c.nDraw.toLocaleString('en-US')} samples from the posterior for the share of water $p$ (${c.A}, flat prior), **${c.nBetween.toLocaleString('en-US')}** lie between 0.5 and 0.75.

What is the posterior probability that $p$ is between 0.5 and 0.75?`,
      answer: c => ({ value: c.pBetween, tol: 0.004 }),
      digits: 3,
      hints: [c => md`Divide ${c.nBetween} by ${c.nDraw}.`],
      feedback: {
        right: c => md`$${c.nBetween} / ${c.nDraw} = ${fmt(c.pBetween, 3)}$. About ${pct(c.pBetween, 0)} of the posterior probability lies between 0.5 and 0.75. No integral was needed.`,
        wrong: c => md`Divide the number of samples in the region by the number of samples: $${c.nBetween} / ${c.nDraw}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'boundary-to-mass',
      title: 'From a share to a boundary',
      body: c => md`
The ${c.nDots} dots stand for ${c.nDraw.toLocaleString('en-US')} samples from the posterior for the share of water $p$ (${c.A}, flat prior). Dots below the boundary are marked. (Dots are stacked in columns, so a column the boundary cuts through can be partly marked.)

A fixed boundary gives a probability. Now go the other way: **drag the boundary to the value of $p$ that has 80% of the samples below it.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          handles: [{ id: 'cut', axis: 'x', value: 0.5, label: 'boundary', clamp: [0, 1] }],
          yTicks: [], grid: false, height: 240,
          view: s => {
            const share = c.shareBelow(s.cut), n = c.dotsBelow(s.cut);
            return {
              x: [0, 1], y: [0, 1], xLabel: 'share of water, p',
              dotplots: [{ values: c.globe.dots, bins: 25, color: 1, mark: v => v < s.cut }],
              readout: md`Boundary at $p = ${fmt(s.cut, 3)}$: **${n} of ${c.nDots} dots** are below it (${pct(share, 1)} of the samples).`,
              out: { share, dots: n },
            };
          },
        },
      }),
      check: (c, w) => (w.dots === 0.8 * c.nDots || Math.abs(w.share - 0.8) < 0.012 ? true : { ok: false, msg: md`${w.dots} of ${c.nDots} dots (${pct(w.share, 1)} of the samples) are below the boundary. Aim for 80%.` }),
      solution: c => ({ cut: c.q80 }),
      hints: [c => md`80% of ${c.nDots} dots is ${0.8 * c.nDots} dots.`, md`Move right to put more dots below the boundary. The value is a little above 0.75.`],
      feedback: {
        right: c => md`About $p = ${fmt(c.q80, 2)}$. That value is the **80th percentile** of the samples. A boundary gives a share, and a share gives a boundary: the same samples read in two directions.`,
        wrong: md`Count the marked dots.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'pi-or-hpdi',
      body: c => md`
For the posterior of ${c.A} (flat prior), the 89% percentile interval and the 89% HPDI nearly coincide. For ${c.B}, where the posterior piles up against $p = 1$, they differ clearly.

What is the sensible conclusion for practice?`,
      options: c => [
        { text: 'The two tend to agree for symmetric, single-peaked posteriors. If the choice of interval changes the message, show the whole posterior instead', correct: true, why: md`An interval is a two-number summary of a curve. When two reasonable summaries disagree, the curve has a shape that two numbers cannot carry, so plot it. The HPDI also has a cost: it is noisier. Across 30 fresh sets of 1,000 samples from the globe posterior, the lower end of the 89% HPDI varied with a standard deviation of ${fmt(c.noise.hp, 3)}, against ${fmt(c.noise.pi, 3)} for the PI.` },
        { text: 'Always use the HPDI: being narrower, it is the more precise estimate', misconception: 'narrower-is-better', why: md`Narrower is its definition, not a gain in information. Both intervals describe the same posterior, and the HPDI is the noisier of the two when computed from samples.` },
        { text: 'Always use the PI: the HPDI is wrong for skewed posteriors', why: md`It is the other way round. The skewed case is where the PI leaves out the most plausible values.` },
        { text: 'Whichever excludes the value you want to rule out', misconception: 'interval-is-test', why: md`Choosing a summary by the conclusion it supports is not analysis. Neither interval is a test.` },
      ],
      hints: [md`What does it tell you about a posterior when two honest summaries of it differ?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'interval-meaning',
      body: c => md`
A globe is tossed nine times and lands on water six times. With a binomial likelihood and a flat prior, the 89% percentile interval for the share of water $p$ is ${fmt(c.g89.pi[0], 2)} to ${fmt(c.g89.pi[1], 2)}.

Which statement about it is right?`,
      options: [
        { text: 'Given the model and the prior, 89% of the posterior probability lies in that range. The 89 is a convention: 50%, 80% or 95% would be equally legitimate', correct: true, why: md`An interval reports where the posterior mass is, conditional on the model. Statistical Rethinking uses 89% partly to avoid the reflex that treats 95% as a threshold of proof. No share is special.` },
        { text: 'Values outside the range have been rejected at the 11% level', misconception: 'interval-is-test', why: md`An interval is a summary, not a test. Values just outside are barely less plausible than values just inside.` },
        { text: 'If the experiment were repeated many times, 89% of the tosses would fall in that range', misconception: 'interval-about-data', why: md`The interval is about the parameter $p$, not about future tosses. Predictions for new data come from the posterior predictive distribution, later in this unit.` },
        { text: 'The true share of water lies in that range with 89% probability, whatever model is used', misconception: 'interval-ignores-model', why: md`The probability statement holds inside the model: it assumes the binomial likelihood and the flat prior. A different model gives a different interval.` },
      ],
      hints: [md`Two things to check in each option: is it about the parameter, and does it remember the model?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'credible-vs-confidence',
      title: 'Same numbers, two meanings',
      body: c => md`
A poll asks ${c.poll.n.toLocaleString('en-US')} voters and ${c.poll.yes} say yes.

- A Bayesian analysis (binomial likelihood, flat prior) gives a 95% percentile interval for the share of yes-voters of ${fmt(c.poll.pi[0], 3)} to ${fmt(c.poll.pi[1], 3)}.
- A classical analysis gives a 95% confidence interval of ${fmt(c.poll.ci[0], 3)} to ${fmt(c.poll.ci[1], 3)}.

The numbers almost coincide. Which description of what the two intervals claim is correct?`,
      options: [
        { text: 'Posterior interval: given the model and prior, 95% of the posterior probability for the share lies inside. Confidence interval: the procedure captures the true share in 95% of repeated polls', correct: true, why: md`The posterior interval is a probability statement about the parameter, made inside the model. The confidence interval's 95% describes the long-run behaviour of the method, not this one interval. With this much data and a flat prior the two happen to give nearly the same numbers.` },
        { text: 'Both say that this particular interval has a 95% probability of containing the true share, whatever is assumed', misconception: 'ci-prob-this-interval', why: md`That is not what a confidence interval claims: its 95% belongs to the procedure. The posterior interval does make a probability statement, but only given its model and prior.` },
        { text: 'Both show that the share is above one half at the 5% significance level', misconception: 'interval-is-test', why: md`A posterior interval is a summary of where the probability lies, not a test. Whether 0.5 falls just inside or just outside depends on the arbitrary 95%.` },
        { text: 'Both say that 95% of future polls of this size will give a share inside the interval', misconception: 'interval-about-data', why: md`Both intervals are about the unknown share, not about future samples. A range for future poll results would have to add the sampling variation of a new poll.` },
      ],
      hints: [md`For each interval ask: is the 95% a statement about the parameter given a model, or about a procedure repeated many times?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-intervals',
      title: 'From memory',
      body: md`Without looking back: how do you get a probability and an interval from posterior samples, how do the percentile interval and the HPDI differ, and what should you do when they disagree?`,
      model: md`
The probability of a region is the share of samples in it, and interval ends are percentiles of the sorted samples. A **percentile interval** leaves the same share of samples outside at each end. An **HPDI** is the narrowest interval holding the stated share.

They nearly agree for symmetric, single-peaked posteriors and differ for skewed ones, where the percentile interval can leave out the most plausible value. When they disagree, show the whole posterior. Either interval is a summary given the model and prior, with a conventional share, and not a test.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Work with samples.** The probability of a region is the share of samples in it. A percentile is read off the sorted samples.
- A **percentile interval** leaves equal probability in each tail. An **HPDI** is the narrowest interval with the stated probability.
- They agree for roughly symmetric posteriors and differ for skewed ones: for ${c.B} the 50% PI stops at ${fmt(c.t50.pi[1], 2)} and misses the peak at 1. When they differ, plot the posterior.
- The share (89%, 95%, 50%) is a **convention**. An interval is a summary of the posterior, conditional on the model, and never a test.

Next: what to report when a single number is wanted, and why the answer depends on what a mistake costs.`,
    },
  ],
};
