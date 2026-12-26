import { md, fmt, pct } from '../../../app/runtime/md.js';

export default {
  id: 'f06-sampling-variation',
  title: 'Sampling variation and the standard error',
  track: 'foundations',
  minutes: 11,
  question: 'Two random samples from the same population give two different means. How far from the truth should you expect a sample mean to land?',
  summary: 'Explain why an estimate changes from sample to sample, and compute the standard error of a mean from the spread of the data and the sample size.',
  prereqs: ['f05-summaries'],
  sources: [{ text: 'Foundations: the sampling distribution of a mean and its standard error. The population is simulated (normal, mean 100, SD 20) with seeded draws, and the rule is checked against those simulations.' }],
  misconceptions: {
    'precision-linear-in-n': 'Expecting precision to grow in proportion to the sample size, not its square root',
    'se-is-measurement-error': 'Reading the standard error as the error of a single measurement',
  },

  setup({ E }) {
    const mu = 100, sigma = 20;
    const S = E.summary;
    const r = new E.RNG('f06-samples');
    const sample = n => Array.from({ length: n }, () => Math.round(r.normal(mu, sigma)));
    const a = sample(10), b = sample(10);
    const seOf = n => sigma / Math.sqrt(n);

    // Seeded check of the sigma / sqrt(n) rule: SD of many sample means at n = 10 and n = 40.
    const sdOfMeans = (n, seed) => {
      const g = new E.RNG(seed);
      const means = [];
      for (let i = 0; i < 5000; i++) { let t = 0; for (let j = 0; j < n; j++) t += g.normal(mu, sigma); means.push(t / n); }
      return S.sd(means);
    };
    const sim10 = sdOfMeans(10, 'f06-n10'), sim40 = sdOfMeans(40, 'f06-n40');

    const draw = (rng, s) => {
      const xs = Array.from({ length: s.size }, () => rng.normal(mu, sigma));
      return { stat: S.mean(xs), sample: xs };
    };
    const widget = () => ({
      type: 'sim',
      params: {
        controls: [{ id: 'size', label: 'sample size', min: 5, max: 100, step: 5, value: 10 }],
        draw, seed: 6, x: [80, 120], bins: 40,
        statLabel: 'sample mean', sampleLabel: 'last sample', sampleDigits: 0,
        reference: s => { const d = E.dist.normal(mu, seOf(s.size)); return x => d.pdf(x); },
        marks: () => [{ x: mu, label: `population mean ${mu}` }],
        batches: [1, 100, 1000],
      },
    });

    // Worked example and supported practice.
    const ex = { n: 36, sd: 12, mean: 72 };
    ex.se = ex.sd / Math.sqrt(ex.n);
    const pr = { n: 64, sd: 24 };
    pr.se = pr.sd / Math.sqrt(pr.n);

    // The sampling distribution as 40 equally likely sample means: how many land within `margin` of the truth?
    const dots = 40, dotsTarget = 38, margin = 5;
    const dotValues = n => { const d = E.dist.normal(mu, seOf(n)); return Array.from({ length: dots }, (_, i) => d.quantile((i + 0.5) / dots)); };
    const inside = n => dotValues(n).filter(v => Math.abs(v - mu) <= margin).length;
    let nNeeded = null;
    for (let n = 5; n <= 100 && nNeeded === null; n += 5) if (inside(n) >= dotsTarget) nNeeded = n;
    const exactWithin = n => { const d = E.dist.normal(mu, seOf(n)); return d.cdf(mu + margin) - d.cdf(mu - margin); };

    // Transfer: repeated weighings on a balance.
    const bal = { sd: 0.6, k: 3 };
    bal.se = bal.sd / Math.sqrt(bal.k);
    bal.third = bal.sd / bal.k;

    return {
      mu, sigma, a, b, meanA: S.mean(a), meanB: S.mean(b),
      se10: seOf(10), se40: seOf(40), sim10, sim40, ratio: sim10 / sim40,
      widget, ex, pr,
      dots, dotsTarget, margin, dotValues, inside, nNeeded, seNeeded: seOf(nNeeded), exactNeeded: exactWithin(nNeeded), insideStart: inside(10), exactStart: exactWithin(10),
      third: 9, bal, k3: Math.sqrt(3),
    };
  },

  claims: [
    c => c.meanA !== c.meanB,
    c => Math.abs(c.se10 - 6.3246) < 1e-3 && Math.abs(c.se40 - 3.1623) < 1e-3,
    c => Math.abs(c.se10 / c.se40 - 2) < 1e-12,
    c => Math.abs(c.sim10 - c.se10) < 0.2 && Math.abs(c.sim40 - c.se40) < 0.1,
    c => Math.abs(c.ratio - 2) < 0.1,
    c => c.ex.se === 2 && c.pr.se === 3,
    c => Math.abs(1 / Math.sqrt(c.third) - 1 / 3) < 1e-12,
    // the dot figure: 55 is the smallest sample size on the slider that puts 38 of 40 dots within 5
    c => c.nNeeded === 55 && c.inside(c.nNeeded) >= c.dotsTarget && c.inside(c.nNeeded - 5) < c.dotsTarget && c.insideStart < c.dotsTarget,
    c => c.exactNeeded > 0.92 && c.exactNeeded < 0.95,
    c => c.dotValues(5).every(v => v > 75 && v < 125),
    c => Math.abs(c.k3 - 1.732) < 1e-3 && Math.abs(c.bal.se - 0.3464) < 1e-3 && Math.abs(c.bal.third - 0.2) < 1e-12,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two samples, two answers',
      body: c => md`
Every student in a very large school system takes the same test. Across all of them (the **population**) the scores average **${c.mu}**, with a standard deviation of **${c.sigma}**. You cannot see every score, so you draw a random **sample** of 10 students and take the mean. (The scores here are simulated.)

- Sample 1: ${c.a.join(', ')}. Mean **${fmt(c.meanA, 1)}**
- Sample 2: ${c.b.join(', ')}. Mean **${fmt(c.meanB, 1)}**

Same population, same method, different answers, and neither is exactly ${c.mu}. This is **sampling variation**: a number computed from a sample changes from sample to sample.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Bigger samples',
      body: md`
Imagine repeating this thousands of times: draw 10 students, write down the sample mean, draw again. The sample means scatter around the population mean of 100.

Now do the same with samples **four times as large**: 40 students each. What happens to the scatter of the sample means?`,
      options: [
        { text: 'It stays the same: the population has not changed', misconception: 'se-is-sd', why: md`The spread of single scores stays the same, but a mean of more scores is steadier than a mean of few.` },
        { text: 'It halves', correct: true, why: md`Four times the data gives half the scatter. The scatter shrinks with the square root of the sample size.` },
        { text: 'It drops to a quarter', misconception: 'precision-linear-in-n', why: md`A natural guess, but precision is bought more slowly than that: the scatter shrinks with $\sqrt{n}$, not with $n$.` },
      ],
      reveal: md`The next two figures let you measure the scatter at both sample sizes.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Samples of 10',
      body: md`
Each press draws a fresh sample of 10 simulated students and records its mean. The row above the plot shows the last sample.

Draw one sample at a time for a few presses, then build up a histogram of sample means.`,
      widget: c => c.widget(),
      goal: 'Record at least 1,000 sample means.',
      done: (c, w) => w.n >= 1000,
      solution: { n: 2000 },
      hints: [md`Press +1,000.`],
      feedback: {
        right: (c, w) => md`
The histogram is centred on the population mean, ${c.mu}: sample means are too high about as often as too low.

Its width is what matters now. The ${w.n} sample means have a standard deviation of **${fmt(w.sd, 2)}**, far less than the ${c.sigma} of single scores.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Samples of 40',
      body: md`
The same figure. The dashed curve is the theoretical shape for the chosen sample size.

Move the sample size to 40 and record sample means again. Watch the width of the histogram, not its height.`,
      widget: c => c.widget(),
      goal: 'Set the sample size to 40 and record at least 1,000 sample means.',
      done: (c, w) => w.size === 40 && w.n >= 1000,
      solution: { size: 40, n: 2000 },
      hints: [md`Changing the slider clears the histogram. Set it to 40 first, then press +1,000.`],
      feedback: {
        right: (c, w) => md`
At 40 per sample the standard deviation of the sample means is **${fmt(w.sd, 2)}**, against about ${fmt(c.se10, 2)} at 10 per sample: half.

The individual scores are just as variable as before (look at the last sample). What tightened is the *mean*.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The standard error',
      body: c => md`
[[b:The histogram]] you built is the **sampling distribution** of the mean: the values the sample mean takes across repeated samples.

Its standard deviation has its own name, the **standard error** (SE): the standard deviation of an *estimate* across repeated samples. For the mean of $n$ independent draws from a population with standard deviation $\sigma$:

$$\qb{\text{SE}} = \frac{\sigma}{\sqrt{n}}$$

Here [[b:SE]] is the width of the histogram of sample means, and $\sigma$ is the spread of single scores. With $\sigma = ${c.sigma}$ the rule gives ${fmt(c.se10, 2)} at $n = 10$ and ${fmt(c.se40, 2)} at $n = 40$. A check with 5,000 simulated samples at each size gave ${fmt(c.sim10, 2)} and ${fmt(c.sim40, 2)}.

In practice you have one sample and do not know $\sigma$. You then estimate the standard error as $s / \sqrt{n}$, where $s$ is the sample's standard deviation.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: a standard error from one sample',
      body: c => md`
A nurse records the resting heart rate of **${c.ex.n} patients**. The mean is ${c.ex.mean} beats per minute and the standard deviation is **${c.ex.sd}**. Find the estimated standard error of the mean.`,
      lines: [
        c => md`There is one sample, so use the estimate $s / \sqrt{n}$ with $s = ${c.ex.sd}$ and $n = ${c.ex.n}$.`,
        c => md`$\sqrt{${c.ex.n}} = ${Math.sqrt(c.ex.n)}$.`,
        c => md`$\text{SE} = ${c.ex.sd} / ${Math.sqrt(c.ex.n)} = ${fmt(c.ex.se, 0)}$ beats per minute.`,
        c => md`Two different spreads are now on the table: single patients differ from the mean by about ${c.ex.sd}, and the mean of ${c.ex.n} patients would differ from sample to sample by about ${fmt(c.ex.se, 0)}.`,
      ],
      ask: c => md`What does the standard error of ${fmt(c.ex.se, 0)} describe?`,
      options: c => [
        { text: `How much the mean of ${c.ex.n} patients would vary from one sample of ${c.ex.n} to another`, correct: true, why: md`The standard error is the standard deviation of the estimate across repeated samples. It says how far a typical sample mean lands from the population mean.` },
        { text: 'How much individual patients\' heart rates differ from each other', misconception: 'se-is-sd', why: md`That is the standard deviation of the data, ${c.ex.sd}. Dividing by $\sqrt{n}$ turns it into a statement about the mean, not about patients.` },
        { text: 'The error made in measuring each patient\'s heart rate', misconception: 'se-is-measurement-error', why: md`Nothing here says how accurate a single measurement is. The "error" in standard error is the gap between a sample mean and the population mean, which exists even with perfect measurements, because a sample is not the whole population.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'se-from-sd', support: true,
      title: 'Your turn',
      body: c => md`
The standard error of a mean is estimated by $s / \sqrt{n}$: the sample's standard deviation divided by the square root of the sample size.

A baker weighs **${c.pr.n} loaves**. Their standard deviation is **${c.pr.sd} g**. What is the estimated standard error of their mean weight, in grams?`,
      answer: c => ({ value: c.pr.se, tol: 0.05 }),
      digits: 2,
      unit: 'g',
      hints: [c => md`$\sqrt{${c.pr.n}} = ${Math.sqrt(c.pr.n)}$`],
      feedback: {
        right: c => md`$${c.pr.sd} / \sqrt{${c.pr.n}} = ${fmt(c.pr.se, 0)}$ g. Single loaves scatter by about ${c.pr.sd} g; the mean of ${c.pr.n} of them scatters by about ${fmt(c.pr.se, 0)} g.`,
        wrong: c => md`Use $s / \sqrt{n}$ with $s = ${c.pr.sd}$ and $n = ${c.pr.n}$. Dividing by $n$ itself, or not dividing at all, gives a different number.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'n-for-third',
      title: 'The price of precision',
      body: md`
You want to cut the standard error of a mean to **one third** of its current value, without changing how variable single measurements are.

By what factor must the sample size grow?`,
      answer: c => ({ value: c.third, tol: 0.01 }),
      digits: 0,
      hints: [md`How does the standard error of a mean depend on the sample size $n$?`, md`If $\sqrt{n}$ must triple, $n$ must grow by $3^2$.`],
      feedback: {
        right: c => md`${c.third} times. Each further gain in precision costs more than the last: halving the standard error takes 4 times the data, cutting it to a third takes ${c.third} times.`,
        wrong: md`The standard error is $\sigma / \sqrt{n}$. For it to fall to a third, $\sqrt{n}$ has to triple, so $n$ has to grow by $3 \times 3$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'sd-vs-se',
      title: 'Two spreads',
      body: md`
You collect 20 measurements, then extend the study to 2,000 measurements from the same population.

What happens to the **standard deviation of the data** and to the **standard error of the mean**?`,
      options: [
        { text: 'Both shrink by a factor of 10', misconception: 'se-is-sd', why: md`Only the standard error does. The standard deviation describes how much single measurements differ from each other, and collecting more of them does not make them more alike.` },
        { text: 'The standard deviation stays about the same; the standard error shrinks by a factor of 10', correct: true, why: md`The standard deviation estimates a fixed property of the population. The standard error is $s / \sqrt{n}$, and $n$ grew 100-fold, so $\sqrt{n}$ grew 10-fold. One describes the data, the other describes the precision of the estimate.` },
        { text: 'The standard deviation shrinks; the standard error stays about the same', misconception: 'se-is-sd', why: md`This is the wrong way round. The spread of single measurements is a property of the population; the precision of the mean is what improves.` },
        { text: 'The standard deviation stays about the same; the standard error shrinks by a factor of 100', misconception: 'precision-linear-in-n', why: md`The standard error falls with $\sqrt{n}$, not with $n$: 100 times the data gives 10 times the precision.` },
      ],
      hints: [md`One of the two has $\sqrt{n}$ in its formula. The other does not.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'n-for-precision',
      title: 'How large a sample?',
      body: c => md`
Test scores in a population have mean ${c.mu} and standard deviation ${c.sigma}. The figure shows the sampling distribution of the sample mean as **${c.dots} equally likely sample means**, one dot each. The band marks the means that land **within ${c.margin} points** of the population mean.

Find the **smallest sample size on the slider** that puts at least ${c.dotsTarget} of the ${c.dots} dots inside the band.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 240, yTicks: [], grid: false,
          controls: [{ id: 'size', label: 'sample size', min: 5, max: 100, step: 5, value: 10 }],
          view: s => {
            const k = c.inside(s.size);
            return {
              x: [75, 125], y: [0, 1], xLabel: 'sample mean',
              bands: [{ x1: c.mu - c.margin, x2: c.mu + c.margin, color: 1 }],
              dotplots: [{ values: c.dotValues(s.size), bins: 50, color: 1, mark: v => Math.abs(v - c.mu) <= c.margin }],
              vlines: [{ x: c.mu, label: `population mean ${c.mu}`, dash: true }],
              readout: md`Sample size **${s.size}**: standard error $${c.sigma}/\sqrt{${s.size}}$ = **${(c.sigma / Math.sqrt(s.size)).toFixed(2)}**. Inside the band: **${k}** of ${c.dots} sample means.`,
              out: { inside: k },
            };
          },
        },
      }),
      check: (c, w) => {
        if (w.inside < c.dotsTarget) return { ok: false, msg: `Only ${w.inside} of the ${c.dots} sample means are inside the band. A larger sample tightens them.` };
        if (w.size > c.nNeeded) return { ok: false, msg: `That works (${w.inside} of ${c.dots} inside), but a smaller sample is enough. Find the smallest one.` };
        return true;
      },
      solution: c => ({ size: c.nNeeded }),
      hints: [md`Raise the sample size and watch the dots pull in towards the centre.`, c => md`Step the slider up from 10 until the readout first shows ${c.dotsTarget} of ${c.dots}.`],
      feedback: {
        right: c => md`
A sample of **${c.nNeeded}** is enough: the standard error is then ${fmt(c.seNeeded, 2)}, and all but two of the ${c.dots} equally likely sample means land within ${c.margin} points. With 10 students it was ${c.insideStart} of ${c.dots}.

Dots read a probability to the nearest 1 in ${c.dots}. Computed exactly, a sample of ${c.nNeeded} lands within ${c.margin} points with probability ${pct(c.exactNeeded, 1)}, against ${pct(c.exactStart, 1)} for a sample of 10.`,
        wrong: md`Read the count under the figure.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'triplicate-noise',
      title: 'Weighing three times',
      body: c => md`
A laboratory balance gives a slightly different reading each time the same object is weighed: readings scatter around the true weight with a standard deviation of **${fmt(c.bal.sd, 1)} mg**. The protocol is to weigh each object **${c.bal.k} times** and report the mean of the readings.

Compared with a single reading, how much does the **reported value** scatter around the true weight? Treat the readings as independent.`,
      options: c => [
        { text: `About ${fmt(c.bal.third, 1)} mg: a third as much`, misconception: 'precision-linear-in-n', why: md`The scatter of a mean falls with the square root of the number of readings, not with the number itself: $${fmt(c.bal.sd, 1)} / \sqrt{${c.bal.k}}$, not $${fmt(c.bal.sd, 1)} / ${c.bal.k}$.` },
        { text: `About ${fmt(c.bal.se, 2)} mg: divided by $\\sqrt{${c.bal.k}}$`, correct: true, why: md`The reported value is a mean of ${c.bal.k} independent readings, so its standard error is $${fmt(c.bal.sd, 1)} / \sqrt{${c.bal.k}} = ${fmt(c.bal.se, 2)}$ mg. $\sqrt{${c.bal.k}} \approx ${fmt(c.k3, 2)}$, so three readings cut the noise by a little over 40%, not by two thirds.` },
        { text: `Still ${fmt(c.bal.sd, 1)} mg: it is the same object and the same balance`, misconception: 'se-is-sd', why: md`Each single reading still scatters by ${fmt(c.bal.sd, 1)} mg, but the question is about the mean of three. Each reading is a new random draw, and a mean of three draws is steadier than one.` },
      ],
      hints: [md`The reported value is a mean. What is the standard error of a mean of $n$ independent draws?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-standard-error',
      title: 'From memory',
      body: md`Without looking back: what is a standard error, how does it differ from the standard deviation of the data, and how does it depend on the sample size?`,
      model: md`
The standard error is the standard deviation of an estimate (such as a sample mean) across repeated samples: the width of its sampling distribution. It says how far a typical estimate lands from the true value.

The standard deviation of the data describes how much single observations differ from each other, and does not shrink as more data are collected. The standard error of a mean is $\sigma / \sqrt{n}$, estimated by $s / \sqrt{n}$, so four times the data halves it.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A statistic computed from a sample varies from sample to sample. Its distribution across repeated samples is the **sampling distribution**.
- The **standard error** is the standard deviation of that distribution: the SD of the *estimate*, not of the data.
- For a mean, $\text{SE} = \sigma / \sqrt{n}$, estimated by $s / \sqrt{n}$.
- Precision grows with $\sqrt{n}$: four times the data halves the standard error (here ${fmt(c.se10, 2)} to ${fmt(c.se40, 2)}).

The next lesson asks what *shape* the sampling distribution has.`,
    },
  ],
};
