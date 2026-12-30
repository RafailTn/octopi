import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'f10-intervals',
  title: 'Confidence intervals and the bootstrap',
  track: 'foundations',
  minutes: 15,
  question: 'Your estimate would have come out differently on another sample. How do you report a range instead of one number, and what does its "95%" promise?',
  summary: 'Build an interval estimate by bootstrap resampling, and state correctly what the 95% of a confidence interval refers to.',
  prereqs: ['f06-sampling-variation', 'f07-clt'],
  sources: [{ text: 'Foundations: confidence intervals, coverage and the percentile bootstrap (Efron). All data in this lesson are simulated.' }],
  misconceptions: {
    'ci-is-data-range': 'Reading a confidence interval for a mean as the range that holds 95% of the measurements',
    'ci-next-mean': 'Expecting 95% of repeat estimates to fall inside the first study\'s interval',
    'more-confidence-narrower': 'Thinking a higher confidence level gives a narrower, more precise interval',
    'bootstrap-creates-information': 'Expecting the bootstrap to supply variation that the sample does not show',
    'percentile-tails-wrong': 'Leaving the wrong share in each tail of a percentile interval',
  },

  setup({ E }) {
    const S = E.summary;
    const mu = 10, sigma = 3, n = 20;
    const r = new E.RNG('f10-data');
    const sample = Array.from({ length: n }, () => S.round(r.normal(mu, sigma), 1));
    const xbar = S.mean(sample), s = S.sd(sample), se = s / Math.sqrt(n);
    const boot = E.tests.bootstrap(sample, { reps: 10000, seed: 10, prob: 0.95 });
    const boot90 = E.tests.bootstrap(sample, { reps: 10000, seed: 10, prob: 0.9 });
    const tci = E.tests.meanCI(sample, 0.95);
    const tci99 = E.tests.meanCI(sample, 0.99);

    const bootWidget = (n0 = 0) => ({
      type: 'sim',
      params: {
        n0,
        draw: rng => { const xs = rng.sample(sample, n, true); return { stat: S.mean(xs), sample: xs }; },
        seed: 10, bins: 40, x: [xbar - 4.5 * se, xbar + 4.5 * se],
        statLabel: 'mean of the resample', sampleLabel: 'last resample', sampleDigits: 1,
        marks: () => [{ x: boot.ci[0], label: `Reference 2.5% · ${boot.ci[0].toFixed(2)}` }, { x: boot.ci[1], label: `Reference 97.5% · ${boot.ci[1].toFixed(2)}` }],
        batches: [1, 100, 1000],
      },
    });

    // Coverage picture: 100 samples from a population whose mean we know, one t interval each.
    const K = 100, XR = [mu - 6, mu + 6];
    const tq = (m, level) => E.dist.studentT(m - 1).quantile(1 - (1 - level) / 2);
    const cache = new Map();
    const batch = (size, level) => {
      const key = `${size}|${level}`;
      if (cache.has(key)) return cache.get(key);
      const g = new E.RNG(`f10-batch|${size}`), q = tq(size, level);
      const out = [];
      for (let i = 0; i < K; i++) {
        const xs = Array.from({ length: size }, () => g.normal(mu, sigma));
        const m = S.mean(xs), half = q * S.sd(xs) / Math.sqrt(size);
        out.push({ m, lo: m - half, hi: m + half, miss: m - half > mu || m + half < mu });
      }
      cache.set(key, out);
      return out;
    };
    // One study at a time: the stepper adds the next study's interval.
    const coverWidget = (study0 = 1) => ({
      type: 'fnplot',
      params: {
        height: 460,
        controls: [
          { id: 'study', label: 'studies shown', type: 'stepper', min: 1, max: K, value: study0, interval: 110 },
          { id: 'size', label: 'sample size', min: 10, max: 100, step: 5, value: n },
          { id: 'level', label: 'confidence level', options: [{ value: 0.8, label: '80%' }, { value: 0.9, label: '90%' }, { value: 0.95, label: '95%' }, { value: 0.99, label: '99%' }], value: 0.95 },
        ],
        view: st => {
          const ivs = batch(st.size, st.level).slice(0, st.study);
          const misses = ivs.filter(o => o.miss).length;
          const last = ivs[ivs.length - 1];
          const width = S.mean(ivs.map(o => o.hi - o.lo));
          return {
            x: XR, y: [-2, K + 5], xLabel: 'interval for the mean', yLabel: 'simulated study',
            intervals: ivs.map((o, i) => ({ y: i + 1, lo: Math.max(XR[0], o.lo), hi: Math.min(XR[1], o.hi), mid: o.m, r: i === ivs.length - 1 && ivs.length < K ? 4 : o.miss ? 2.6 : 1.6, width: o.miss ? 3.4 : i === ivs.length - 1 && ivs.length < K ? 2.6 : 1.6, color: o.miss ? 0 : 1, opacity: o.miss || i === ivs.length - 1 ? 1 : 0.75, label: o.miss ? 'misses the true mean' : 'covers the true mean' })),
            vlines: [{ x: mu, label: `true mean ${mu}` }],
            legend: [{ label: 'covers the true mean', color: 1 }, { label: 'misses it (thicker)', color: 0 }],
            readout: md`Study ${st.study}: interval ${last.lo.toFixed(2)} to ${last.hi.toFixed(2)}, which **${last.miss ? 'misses' : 'covers'}** the true mean. So far **${misses}** of ${ivs.length} intervals miss. At ${pct(st.level)} confidence the long-run rate is ${fmt(K * (1 - st.level), 0)} in ${K}. Average width: ${width.toFixed(2)}.`,
            out: { misses, width, shown: ivs.length },
          };
        },
      },
    });
    const firstBatchMisses = batch(n, 0.95).filter(o => o.miss).length;
    const firstWidth = S.mean(batch(n, 0.95).map(o => o.hi - o.lo)), wideWidth = S.mean(batch(n, 0.99).map(o => o.hi - o.lo)), bigWidth = S.mean(batch(4 * n, 0.95).map(o => o.hi - o.lo));

    // Long-run coverage, seeded. (1) t intervals; (2) percentile bootstrap intervals, n = 20.
    const g1 = new E.RNG('f10-coverage-t'), q20 = tq(n, 0.95), R1 = 20000;
    let cov = 0, capNext = 0;
    for (let i = 0; i < R1; i++) {
      const xs = Array.from({ length: n }, () => g1.normal(mu, sigma));
      const m = S.mean(xs), half = q20 * S.sd(xs) / Math.sqrt(n);
      if (m - half <= mu && mu <= m + half) cov++;
      // does the mean of a fresh study of the same size land inside this interval?
      const next = S.mean(Array.from({ length: n }, () => g1.normal(mu, sigma)));
      if (m - half <= next && next <= m + half) capNext++;
    }
    const g2 = new E.RNG('f10-coverage-boot'), R2 = 2000, B = 400;
    let covB = 0;
    for (let i = 0; i < R2; i++) {
      const xs = Array.from({ length: n }, () => g2.normal(mu, sigma));
      const means = new Array(B);
      for (let b = 0; b < B; b++) { let t = 0; for (let j = 0; j < n; j++) t += xs[g2.int(n)]; means[b] = t / n; }
      means.sort((a, b) => a - b);
      if (S.quantile(means, 0.025, true) <= mu && mu <= S.quantile(means, 0.975, true)) covB++;
    }

    // The bootstrap cannot invent variation the sample does not show: 3 successes in 3 trials.
    const boot3 = E.tests.bootstrap([1, 1, 1], { reps: 2000, seed: 3, prob: 0.95 });

    const exEst = 12, exSe = 1.5;
    const quick = [xbar - 2 * se, xbar + 2 * se];
    return {
      quick, t975: tq(n, 0.95), firstWidth, wideWidth, bigWidth,
      mu, sigma, n, sample, xbar, s, se, boot, boot90, tci, tci99, bootWidget, coverWidget, K,
      firstBatchMisses, coverT: cov / R1, captureNext: capNext / R1, R1, coverBoot: covB / R2, R2, B, boot3,
      exEst, exSe, exHi: exEst + 2 * exSe, exLo: exEst - 2 * exSe,
      z975: E.dist.normal().quantile(0.975),
    };
  },

  claims: [
    c => c.sample.length === 20,
    c => c.tci[0] < c.mu && c.mu < c.tci[1],
    // bootstrap SE agrees with s / sqrt(n) to within a few percent
    c => Math.abs(c.boot.se / c.se - 1) < 0.06,
    c => c.boot.ci[0] < c.xbar && c.xbar < c.boot.ci[1],
    c => c.boot90.ci[0] > c.boot.ci[0] && c.boot90.ci[1] < c.boot.ci[1],
    c => c.tci99[0] < c.tci[0] && c.tci99[1] > c.tci[1],
    // long-run coverage of the t interval is 95%
    c => Math.abs(c.coverT - 0.95) < 0.005,
    // a repeat study's mean lands in the first interval clearly less often than 95%
    c => c.captureNext > 0.8 && c.captureNext < 0.88,
    // the percentile bootstrap at n = 20 covers a little less than 95%
    c => c.coverBoot < c.coverT && c.coverBoot > 0.9,
    c => c.boot3.ci[0] === 1 && c.boot3.ci[1] === 1,
    c => c.exHi === 15 && c.exLo === 9,
    c => Math.abs(c.z975 - 1.96) < 0.001,
    c => c.firstBatchMisses >= 1 && c.firstBatchMisses <= 12,
    // the three intervals for the sample roughly agree; the t interval is the widest
    c => c.tci[0] < c.quick[0] && c.quick[1] < c.tci[1] && c.t975 > 2 && c.t975 < 2.1,
    c => Math.abs(c.boot.ci[0] - c.quick[0]) < 0.3 * c.se && Math.abs(c.boot.ci[1] - c.quick[1]) < 0.3 * c.se,
    // higher level: wider; four times the sample: about half as wide
    c => c.sample.filter(x => x < c.quick[0] || x > c.quick[1]).length > c.n / 2,
    c => c.wideWidth > c.firstWidth && Math.abs(c.bigWidth / c.firstWidth - 0.5) < 0.06,
    c => c.coverWidget(1).params.view({ study: 100, size: c.n, level: 0.95 }).out.misses === c.firstBatchMisses,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One number is not enough',
      body: c => md`
You measure the nitrate concentration (mg/L) in ${c.n} water samples from one lake (simulated data):

${c.sample.join(', ')}

Their mean is **${fmt(c.xbar, 2)}**. That is a **point estimate** of the lake's mean: a single best guess. Reported alone, it hides what you know about sampling variation: another ${c.n} samples would have given a different mean. The standard error, $s/\sqrt{n} = ${fmt(c.s, 2)}/\sqrt{${c.n}} = ${fmt(c.se, 2)}$, says by about how much.

An **interval estimate** reports a range of values for the unknown mean that are compatible with the data. One way to build it uses nothing but these ${c.n} values.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Resampling your own sample',
      body: c => md`
You cannot draw new samples from the lake, so you draw them from your **sample**, treating it as a stand-in for the population. Each "resample" has ${c.n} values, like the original, and you compute its mean.

If you drew those ${c.n} values **without replacement** (each original value used exactly once), what would the means of the resamples look like?`,
      options: c => [
        { text: 'They would vary around the sample mean', why: md`Without replacement, every resample contains exactly the original ${c.n} values in a different order, so nothing varies.` },
        { text: 'They would all be identical', correct: true, why: md`Each resample would be the same ${c.n} values reshuffled, and the mean ignores order.` },
        { text: 'They would vary around the population mean', why: md`The resamples only ever see your sample. They cannot know the population mean, and without replacement they do not vary at all.` },
      ],
      reveal: c => md`
All identical: ${fmt(c.xbar, 2)} every time. So the draws must be **with replacement**: each of the ${c.n} picks is made from all ${c.n} values, and a value can be picked twice or not at all.

This is the **bootstrap**: resample your data with replacement, recompute the statistic, repeat. Next you will see what the spread of the results looks like.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Build the bootstrap distribution',
      body: c => md`
Each press draws ${c.n} values with replacement from your sample and records their mean. Press **+1** a few times and look for repeated values in the resample shown above the plot.

Build your **bootstrap distribution** in the bars. The fixed lines mark the 2.5th and 97.5th percentiles from a separate **reference run of 10,000 resamples**. Your count starts at zero.`,
      widget: c => c.bootWidget(),
      goal: 'Record at least 2,000 resamples.',
      done: (c, w) => w.n >= 2000,
      solution: { n: 3000 },
      feedback: {
        right: (c, w) => md`
The resample means have a standard deviation of **${fmt(w.sd, 2)}**. Compare the formula $s/\sqrt{n} = ${fmt(c.se, 2)}$: the bootstrap found the standard error without being told a formula.

The fixed lines at **${fmt(c.boot.ci[0], 2)} and ${fmt(c.boot.ci[1], 2)}** enclose the middle 95% of the reference run. Your own resamples may give slightly different limits.`,
      },
    },
    {
      kind: 'predict', phase: 'explore', input: 'numeric',
      title: 'What should "95%" promise?',
      body: md`
An interval that holds the middle 95% of the bootstrap distribution is called a 95% interval. What should that label promise?

Picture 100 labs running the same study, each on its own random sample, each computing a 95% interval for the same unknown mean.

About how many of the 100 intervals do you expect to contain the true mean?`,
      answer: { value: 95, tol: 2 },
      digits: 0,
      hints: [md`The 95% describes how often the method succeeds.`],
      reveal: md`About 95 is what the label is meant to deliver. The next step checks it, in a simulation where the true mean is known.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'One study at a time',
      body: c => md`
Here the true mean is known (${c.mu}), so you can check. Each horizontal line is the 95% interval from one simulated study of ${c.n} samples (computed from the mean and its standard error). Intervals that miss the true mean are drawn thicker.

Step through the first few studies one at a time, then press **Play** until all ${c.K} are shown. Watch what moves and what stays put.`,
      widget: c => c.coverWidget(1),
      goal: c => `Show all ${c.K} studies.`,
      done: (c, w) => w.study >= c.K,
      solution: c => ({ study: c.K }),
      feedback: {
        right: (c, w) => md`
**${w.misses}** of these ${c.K} intervals miss. The true mean never moved: the intervals did. Over ${c.R1.toLocaleString('en-US')} simulated studies of ${c.n} samples, ${pct(c.coverT, 1)} of 95% intervals covered the true mean.

The other two controls: a higher confidence level makes every interval wider (average width ${fmt(c.firstWidth, 2)} at 95%, ${fmt(c.wideWidth, 2)} at 99%). A sample four times as large makes them about half as wide (${fmt(c.bigWidth, 2)}) at the same level, and the share of misses stays the same.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The bootstrap percentile interval',
      body: c => md`
The **bootstrap** imitates repeated sampling: resample the data with replacement, recompute the statistic, repeat.

- The [[b:bootstrap distribution]] is the pile of resampled statistics. Its standard deviation estimates the standard error.
- The **95% percentile bootstrap interval** runs from its 2.5th to its 97.5th percentile, the two marked lines in the 10,000-resample reference run. Here the limits are ${fmt(c.boot.ci[0], 2)} to ${fmt(c.boot.ci[1], 2)}.

When the sampling distribution is close to normal, a formula gives nearly the same range:

$$\text{estimate} \pm 2 \times \text{standard error}$$

The bootstrap needs no formula, so the same recipe works for a median, a ratio or a correlation.`,
      widget: c => c.bootWidget(3000),
    },
    {
      kind: 'read', phase: 'name',
      title: 'What the 95% refers to',
      body: c => md`
A **95% confidence interval** is the output of a method that captures the true value in 95% of repeated studies. That long-run share is the method's **coverage**.

In the figure the true mean is one fixed line. The intervals vary from study to study: [[b:most cover the line]], and about 5 in 100 [[a:miss it]].

So the 95% describes the **procedure**, not one interval. A particular interval either contains the true value or it does not, and you are not told which. From one study you hold a single line of this figure, without knowing whether it is one of the thick ones.`,
      widget: c => c.coverWidget(c.K),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: three intervals for one sample',
      body: c => md`The ${c.n} lake samples have mean **${fmt(c.xbar, 2)}** and standard deviation $s = ${fmt(c.s, 2)}$. Give a 95% confidence interval for the lake's mean nitrate concentration.`,
      lines: [
        c => md`Standard error of the mean: $s/\sqrt{n} = ${fmt(c.s, 2)}/\sqrt{${c.n}} = ${fmt(c.se, 2)}$.`,
        c => md`Quick interval: $${fmt(c.xbar, 2)} \pm 2 \times ${fmt(c.se, 2)}$, which is **${fmt(c.quick[0], 2)} to ${fmt(c.quick[1], 2)}**.`,
        c => md`The 2 rounds ${fmt(c.z975, 2)}, the point that leaves 2.5% in each tail of a normal curve. With only ${c.n} values the standard error is itself an estimate, so the exact method uses a slightly larger multiplier from the t distribution, ${fmt(c.t975, 2)}: ${fmt(c.tci[0], 2)} to ${fmt(c.tci[1], 2)}.`,
        c => md`The percentile bootstrap, with no formula at all, gave ${fmt(c.boot.ci[0], 2)} to ${fmt(c.boot.ci[1], 2)}. The three roughly agree.`,
        md`Reading: this range came from a method that captures the true mean in 95% of repeated studies.`,
      ],
      ask: c => md`Why is the interval built from the standard error (${fmt(c.se, 2)}) and not from the standard deviation of the measurements (${fmt(c.s, 2)})?`,
      options: c => [
        { text: 'The interval is about the mean, and the mean varies from study to study by the standard error; the standard deviation describes single measurements', correct: true, why: md`The question is how far the sample mean may be from the true mean. That is the standard error. Mean ± 2 standard deviations would instead describe where most single measurements fall.` },
        { text: 'Either would do: both measure the spread of the data', misconception: 'se-is-sd', why: md`They answer different questions. The standard deviation (${fmt(c.s, 2)}) is the scatter of single measurements. The standard error (${fmt(c.se, 2)}) is the scatter of the *mean* across repeated samples, smaller by $\sqrt{${c.n}}$.` },
        { text: 'The interval has to contain 95% of the measurements, and two standard errors do that', misconception: 'ci-is-data-range', why: md`A confidence interval for a mean is not meant to contain the measurements, and it does not: most of the ${c.n} values lie outside ${fmt(c.quick[0], 2)} to ${fmt(c.quick[1], 2)}.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'quick-interval-upper', support: true,
      title: 'Your turn: a quick interval',
      body: c => md`
When the sampling distribution of an estimate is close to normal, a quick 95% interval is

$$\text{estimate} \pm 2 \times \text{standard error}$$

A study reports an estimate of ${c.exEst} with a standard error of ${c.exSe}. What is the **upper end** of the quick 95% interval?`,
      answer: c => ({ value: c.exHi, tol: 0.06 }),
      digits: 1,
      hints: [md`Add two standard errors to the estimate.`],
      feedback: {
        right: c => md`$${c.exEst} + 2 \times ${c.exSe} = ${c.exHi}$, and the lower end is ${c.exLo}.`,
        wrong: c => md`The upper end is the estimate plus two standard errors: $${c.exEst} + 2 \times ${c.exSe}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'percentiles-for-90',
      title: 'Which percentiles?',
      body: md`
You have 10,000 bootstrap values of a statistic and want a **90%** percentile interval.

Which two percentiles of the bootstrap values do you take?`,
      options: [
        { text: 'The 10th and the 90th', misconception: 'percentile-tails-wrong', why: md`That leaves 10% in each tail and keeps only the middle 80%.` },
        { text: 'The 5th and the 95th', correct: true, why: md`A 90% interval leaves 10% out, split evenly: 5% in each tail.` },
        { text: 'The 0th and the 90th', misconception: 'percentile-tails-wrong', why: md`That is the lowest 90% of the values, a one-sided range. A percentile interval takes the middle 90%.` },
      ],
      hints: [md`The interval is the middle 90%. How much is left over, and how is it split between the two tails?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'ci-meaning',
      title: 'Say what it means',
      body: c => md`
From ${c.n} water samples, the 95% confidence interval for a lake's mean nitrate concentration is **${fmt(c.tci[0], 2)} to ${fmt(c.tci[1], 2)}** mg/L.

Which statement is correct?`,
      options: c => [
        { text: `There is a 95% probability that the true mean lies between ${fmt(c.tci[0], 2)} and ${fmt(c.tci[1], 2)}`, misconception: 'ci-prob-this-interval', why: md`Tempting, but in this framework the true mean is a fixed number: it is inside this particular interval or it is not. The 95% describes the method across repeated studies. (A Bayesian credible interval does make a probability statement about the parameter, given a model and a prior. That is the modelling track.)` },
        { text: `95% of the measurements lie between ${fmt(c.tci[0], 2)} and ${fmt(c.tci[1], 2)}`, misconception: 'ci-is-data-range', why: md`The interval is about the *mean*, not about single measurements. Single measurements scatter with a standard deviation of ${fmt(c.s, 2)}, far wider than this interval.` },
        { text: 'The interval was produced by a method that captures the true mean in 95% of repeated studies', correct: true, why: md`The method has 95% coverage. Any single interval either contains the true value or does not, and you do not get to know which.` },
        { text: `If the study is repeated, there is a 95% probability that the new mean falls between ${fmt(c.tci[0], 2)} and ${fmt(c.tci[1], 2)}`, misconception: 'ci-next-mean', why: md`A new sample mean has its own sampling variation on top of this one's, so it lands inside the first study's interval less often: in simulation, ${pct(c.captureNext)} of the time on average, not 95%. The coverage statement is about intervals capturing the true mean.` },
      ],
      hints: [md`Across repeated studies, what is random: the true mean, or the intervals?`],
    },
    {
      kind: 'choice', phase: 'practice', id: 'ci-99-wider',
      title: 'More confidence',
      body: c => md`
A 95% confidence interval for a mean, from ${c.n} measurements, is ${fmt(c.tci[0], 2)} to ${fmt(c.tci[1], 2)}. A reviewer asks for a **99%** interval from the same data.

How does the interval change?`,
      options: c => [
        { text: 'It gets narrower, because 99% is more precise', misconception: 'more-confidence-narrower', why: md`More confidence is not more precision. To be right more often with the same data, the method has to claim less.` },
        { text: 'It gets wider', correct: true, why: md`It becomes ${fmt(c.tci99[0], 2)} to ${fmt(c.tci99[1], 2)}. Capturing the true value in 99% of studies instead of 95% needs a wider net. Only more data (or less noise) narrows an interval without giving up confidence.` },
        { text: 'It stays the same; only the label changes', why: md`The level sets how many standard errors the interval extends either side of the estimate, so the interval itself changes.` },
      ],
      hints: [md`To miss the true value less often with the same data, what must the method do?`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'bootstrap-three-of-three',
      title: 'Three patients',
      body: md`
A new treatment is tried on 3 patients and all 3 respond: a response rate of 100%. You bootstrap it, resampling 3 patients with replacement from those 3, many times.

What interval does the percentile bootstrap give for the response rate?`,
      options: c => [
        { text: 'A wide interval, reflecting how little 3 patients can tell you', misconception: 'bootstrap-creates-information', why: md`That is what an honest interval should do, but the bootstrap cannot do it here. It only ever sees three responders.` },
        { text: 'An interval from 100% to 100%, with zero width', correct: true, why: md`Every resample of three responders is three responders, so every bootstrap rate is ${pct(c.boot3.ci[0])}. The bootstrap imitates sampling variation using the variation *in the sample*. With 3 identical values it has nothing to work with, and reports certainty that is not there. For very small samples, use an interval built for the purpose (for a proportion, an exact binomial interval) or a model.` },
        { text: 'It cannot be computed', why: md`It can be computed. The trouble is that the answer, zero width, is misleading.` },
      ],
      hints: [md`Write down one possible resample and its response rate. Then another.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-confidence-interval',
      title: 'From memory',
      body: md`Without looking back: how does the bootstrap produce a 95% interval, what does the "95%" of a confidence interval refer to, and what is one thing it does **not** mean?`,
      model: md`
The bootstrap resamples the data with replacement many times, recomputes the statistic each time, and takes the 2.5th and 97.5th percentiles of the results. When the sampling distribution is near normal, estimate ± 2 standard errors gives about the same range.

The 95% is the **coverage** of the method: 95% of intervals built this way, across repeated studies, capture the true value. It is **not** a 95% probability that this particular interval contains the true value, it is not a range holding 95% of the measurements, and a higher level makes the interval wider, not more precise.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- An **interval estimate** reports a range for the unknown quantity, not just a best guess. A quick version is estimate ± 2 standard errors.
- The **bootstrap** resamples your data with replacement to imitate repeated sampling. The middle 95% of the bootstrap values is a 95% percentile interval. It needs no formula, but it does need a sample large enough to show the variation.
- "95%" is the **coverage** of the method: 95% of intervals built this way capture the true value. It is not a 95% probability about one particular interval.
- Higher confidence means wider intervals. Only more data or less noise narrows them.
- Small-sample caution: with ${c.n} values, the percentile bootstrap covered the true mean in ${pct(c.coverBoot, 1)} of ${c.R2.toLocaleString('en-US')} simulated studies, a little under its nominal 95%.

Next: two variables at once, and how to summarise the relationship between them.`,
    },
  ],
};
